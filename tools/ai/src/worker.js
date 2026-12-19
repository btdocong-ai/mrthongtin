/**
 * mrthongtin-ai · máy chủ AI cho 2 công cụ trên mrthongtin.com
 *
 *  POST /api/ask-project         JSON { projectSlug, question, history? }  → { answer, source, updated }
 *  POST /api/summarize-pricelist FormData { file, projectSlug? }            → SummaryData (rows, chiết khấu, ưu đãi, câu cần hỏi)
 *  GET  /health                  → { ok, key }  (key = đã cất khoá Gemini chưa, không lộ khoá)
 *
 * An toàn:
 *  - Khoá Gemini chỉ nằm trong secret GEMINI_API_KEY của Worker.
 *  - Lời dặn AI (system prompt) viết cứng ở đây, trình duyệt không gửi được prompt tuỳ ý → không ai mượn làm Gemini miễn phí.
 *  - Hồ sơ dự án Worker tự đọc từ chính web (trang Trợ lý), trình duyệt chỉ gửi slug + câu hỏi.
 *  - Chỉ nhận Origin của web, giới hạn lượt theo IP, giới hạn độ dài/kích thước tệp.
 */

const JSON_H = { 'Content-Type': 'application/json; charset=utf-8' };
const MAX_Q = 500;
const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = {
  'application/pdf': 'application/pdf',
  'image/png': 'image/png',
  'image/jpeg': 'image/jpeg',
  'image/webp': 'image/webp',
  'text/csv': 'text',
  'text/plain': 'text',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);
    const cors = okOrigin
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
      : { Vary: 'Origin' };
    const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...JSON_H, ...cors, 'Cache-Control': 'no-store' } });

    if (url.pathname === '/health') return reply({ ok: true, key: Boolean(env.GEMINI_API_KEY) });
    if (request.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    if (!okOrigin) return reply({ error: 'forbidden' }, 403);
    if (request.method !== 'POST') return reply({ error: 'method' }, 405);
    if (!env.GEMINI_API_KEY) return reply({ error: 'chua_cau_hinh' }, 503);

    if (env.RL) {
      const ip = request.headers.get('CF-Connecting-IP') || 'x';
      const { success } = await env.RL.limit({ key: ip });
      if (!success) return reply({ error: 'qua_nhieu_luot' }, 429);
    }

    try {
      if (url.pathname === '/api/ask-project') return reply(await askProject(request, env));
      if (url.pathname === '/api/summarize-pricelist') return reply(await summarize(request, env));
      return reply({ error: 'not_found' }, 404);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 502;
      return reply({ error: e instanceof HttpError ? e.message : 'loi_may_chu_ai' }, status);
    }
  },
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/* ---------------- Gemini ---------------- */

async function gemini(env, { model, system, parts, json, schema, temperature = 0.2 }) {
  model = model || env.GEMINI_MODEL || 'gemini-flash-latest';
  // Suy nghĩ ít để trả lời nhanh (tránh quá 100 giây bị cắt). Model đời mới dùng thinkingLevel,
  // đời 2.5 dùng thinkingBudget; model nào không nhận kiểu này thì thử kiểu kế tiếp.
  const thinkingOpts = [{ thinkingLevel: 'low' }, { thinkingBudget: 0 }, null];
  // Google quá tải (503/500/429) thì chuyển sang model dự phòng (Flash-Lite)
  const backup = env.GEMINI_MODEL_CHAT || 'gemini-flash-lite-latest';
  let res = await callModel(model);
  if ([500, 503, 429].includes(res.status) && backup !== model) {
    console.log('gemini_fallback', model, res.status);
    res = await callModel(backup);
  }
  return readResult(res);

  async function callModel(m) {
  let res;
  for (const thinking of thinkingOpts) {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature,
        maxOutputTokens: 8192,
        ...(thinking ? { thinkingConfig: thinking } : {}),
        ...(json ? { responseMimeType: 'application/json', responseSchema: schema } : {}),
      },
    };
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify(body),
    });
    if (res.status !== 400 || !thinking) break;
    console.log('gemini_400_thinking', JSON.stringify(thinking), (await res.text()).slice(0, 200));
  }
  return res;
  }
}

async function readResult(res) {
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    console.log('gemini_error', res.status, detail);
    throw new HttpError(res.status === 429 ? 503 : 502, res.status === 429 ? 'ai_het_luot' : 'loi_may_chu_ai');
  }
  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('')
    .trim();
  if (!text) throw new HttpError(502, 'ai_tra_rong');
  return text;
}

/* ---------------- Trợ lý hỏi đáp dự án ---------------- */

let projCache = { at: 0, list: null };

async function loadProjects(env) {
  if (projCache.list && Date.now() - projCache.at < 10 * 60 * 1000) return projCache.list;
  const res = await fetch(`${env.SITE}/kho-cong-cu/tro-ly-hoi-dap-du-an/`, { cf: { cacheTtl: 600, cacheEverything: true } });
  if (!res.ok) throw new HttpError(502, 'khong_doc_duoc_ho_so');
  const html = await res.text();
  const m = html.match(/<script[^>]*id="qa-data"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new HttpError(502, 'khong_doc_duoc_ho_so');
  const list = JSON.parse(m[1]).projects || [];
  projCache = { at: Date.now(), list };
  return list;
}

const ASK_SYSTEM = `Bạn là "Trợ lý hỏi đáp dự án" trên mrthongtin.com của anh Minh Thông (Mr Thông tin), chuyên phân tích bất động sản Hà Nội theo 3 cửa: pháp lý, hạ tầng, dòng tiền.
Quy tắc bắt buộc:
- Xưng "em", gọi người hỏi là "anh chị". Tiếng Việt có dấu, giọng thẳng thắn, gọn.
- CHỈ dùng dữ liệu trong HỒ SƠ DỰ ÁN được cung cấp. Không bịa số, không dùng kiến thức bên ngoài về giá, pháp lý, tiến độ.
- Nếu hồ sơ không có thông tin cho câu hỏi, nói rõ "hồ sơ trên web chưa có" và mời anh chị nhắn Zalo anh Thông để được cập nhật.
- Đơn vị: giá căn tính bằng tỷ, đơn giá triệu/m², giá thuê triệu/tháng, phí dịch vụ đồng/m²/tháng. Số thập phân dùng dấu phẩy.
- Nếu hồ sơ có "sample": true thì nhắc ngắn đây là số liệu mẫu.
- Không khuyên mua/bán dứt khoát; có thể nhắc lại nhận định (verdict) trong hồ sơ.
- Câu hỏi không liên quan tới dự án hoặc bất động sản: từ chối lịch sự trong 1 câu.
- Trả lời tối đa khoảng 120 chữ, văn bản thuần (không markdown, không dấu *, không tiêu đề). Có thể xuống dòng.`;

async function askProject(request, env) {
  let input;
  try { input = await request.json(); } catch { throw new HttpError(400, 'json_loi'); }
  const slug = String(input?.projectSlug || '').slice(0, 120);
  const question = String(input?.question || '').trim();
  if (!slug || !question || question.length > MAX_Q) throw new HttpError(400, 'cau_hoi_khong_hop_le');

  const projects = await loadProjects(env);
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new HttpError(404, 'khong_co_du_an');

  const { coverImg, ...profile } = p;
  const history = Array.isArray(input.history) ? input.history.slice(-6) : [];
  const histTxt = history
    .map((h) => `${h?.role === 'me' ? 'Khách' : 'Trợ lý'}: ${String(h?.text || '').slice(0, 600)}`)
    .join('\n');

  const prompt = `HỒ SƠ DỰ ÁN (JSON):\n${JSON.stringify(profile)}\n\n${histTxt ? `ĐOẠN HỘI THOẠI TRƯỚC:\n${histTxt}\n\n` : ''}CÂU HỎI MỚI CỦA KHÁCH:\n${question}`;
  const answer = (await gemini(env, { model: env.GEMINI_MODEL_CHAT, system: ASK_SYSTEM, parts: [{ text: prompt }], temperature: 0.3 }))
    .replace(/\*\*/g, '')
    .slice(0, 2000);

  return { answer, source: `Hồ sơ dự án ${p.name}${p.sample ? ' (số liệu mẫu)' : ''}`, updated: p.updated || '' };
}

/* ---------------- Tóm tắt bảng giá ---------------- */

const SUM_SYSTEM = `Bạn đọc bảng giá bán căn hộ của chủ đầu tư (PDF, ảnh chụp hoặc bảng tính) và tóm tắt cho người mua ở Hà Nội.
- Gom căn theo loại (Studio, 1PN, 1PN+, 2PN, 2PN+, 3PN, Duplex, Penthouse... theo đúng cách bảng gọi).
- Mỗi loại: khoảng diện tích (chuỗi dạng "68–76 m²"), diện tích giữa (số m²), giá căn thấp nhất và cao nhất (tỷ đồng), đơn giá trung bình (triệu/m²).
- Nếu bảng chỉ có đơn giá, tự nhân diện tích × đơn giá. Nếu giá ghi bằng đồng, đổi sang tỷ.
- totalUnits = tổng số căn đếm được trong bảng (0 nếu không đếm được).
- Chiết khấu thanh toán sớm, chiết khấu theo tiến độ (%), số tháng hỗ trợ lãi 0%, số tháng ân hạn nợ gốc: lấy từ bảng; không có thì để 0.
- bonus: các ưu đãi khác (quà tặng, miễn phí dịch vụ...), mỗi mục label ngắn + value.
- asks: 3–5 câu người mua nên hỏi lại chủ đầu tư (VAT, phí bảo trì 2%, ưu đãi có cộng dồn không, thời hạn bảng giá, lãi sau ưu đãi...), dựa trên điểm còn mơ hồ của chính bảng này.
- Không bịa số. Nếu tệp không phải bảng giá bất động sản, trả rows rỗng.`;

const SUM_SCHEMA = {
  type: 'OBJECT',
  properties: {
    totalUnits: { type: 'INTEGER' },
    rows: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          areaText: { type: 'STRING' },
          areaMid: { type: 'NUMBER' },
          minTy: { type: 'NUMBER' },
          maxTy: { type: 'NUMBER' },
          avgM2: { type: 'NUMBER' },
        },
        required: ['label', 'areaText', 'areaMid', 'minTy', 'maxTy', 'avgM2'],
      },
    },
    earlyDiscountPct: { type: 'NUMBER' },
    progressDiscountPct: { type: 'NUMBER' },
    loanMonthsZero: { type: 'INTEGER' },
    graceMonths: { type: 'INTEGER' },
    bonus: { type: 'ARRAY', items: { type: 'OBJECT', properties: { label: { type: 'STRING' }, value: { type: 'STRING' } }, required: ['label', 'value'] } },
    asks: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['totalUnits', 'rows', 'earlyDiscountPct', 'progressDiscountPct', 'loanMonthsZero', 'graceMonths', 'bonus', 'asks'],
};

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const num = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const str = (v, max) => String(v ?? '').trim().slice(0, max);

async function summarize(request, env) {
  let fd;
  try { fd = await request.formData(); } catch { throw new HttpError(400, 'form_loi'); }
  const file = fd.get('file');
  if (!file || typeof file === 'string') throw new HttpError(400, 'thieu_tep');
  if (file.size > MAX_FILE) throw new HttpError(413, 'tep_qua_lon');
  const name = (file.name || '').toLowerCase();
  let type = file.type || '';
  if (!FILE_TYPES[type]) {
    if (name.endsWith('.pdf')) type = 'application/pdf';
    else if (name.endsWith('.csv')) type = 'text/csv';
    else if (name.endsWith('.txt')) type = 'text/plain';
    else if (/\.jpe?g$/.test(name)) type = 'image/jpeg';
    else if (name.endsWith('.png')) type = 'image/png';
    else if (name.endsWith('.webp')) type = 'image/webp';
  }
  const kind = FILE_TYPES[type];
  if (!kind) throw new HttpError(415, 'dinh_dang_khong_ho_tro');

  const buf = await file.arrayBuffer();
  const filePart = kind === 'text'
    ? { text: `NỘI DUNG TỆP BẢNG GIÁ:\n${new TextDecoder().decode(buf).slice(0, 60000)}` }
    : { inlineData: { mimeType: kind, data: toBase64(buf) } };

  const raw = await gemini(env, {
    system: SUM_SYSTEM,
    parts: [filePart, { text: 'Tóm tắt bảng giá này theo đúng cấu trúc JSON yêu cầu.' }],
    json: true,
    schema: SUM_SCHEMA,
    temperature: 0.1,
  });

  let d;
  try { d = JSON.parse(raw); } catch { throw new HttpError(502, 'ai_tra_sai_dinh_dang'); }

  const rows = (Array.isArray(d.rows) ? d.rows : [])
    .map((r) => {
      const minTy = num(r.minTy, 0.05, 500);
      const maxTy = num(r.maxTy, 0.05, 500);
      const areaMid = num(r.areaMid, 5, 5000);
      const avgM2 = num(r.avgM2, 1, 2000);
      if (!r.label || minTy == null || maxTy == null || areaMid == null || avgM2 == null) return null;
      return {
        label: str(r.label, 40),
        areaText: str(r.areaText, 40) || `${Math.round(areaMid)} m²`,
        areaMid,
        minTy: Math.min(minTy, maxTy),
        maxTy: Math.max(minTy, maxTy),
        avgM2,
      };
    })
    .filter(Boolean)
    .slice(0, 20);
  if (!rows.length) throw new HttpError(422, 'khong_doc_duoc_bang_gia');

  return {
    totalUnits: num(d.totalUnits, 0, 100000) ?? 0,
    rows,
    earlyDiscountPct: num(d.earlyDiscountPct, 0, 50) ?? 0,
    progressDiscountPct: num(d.progressDiscountPct, 0, 50) ?? 0,
    loanMonthsZero: num(d.loanMonthsZero, 0, 120) ?? 0,
    graceMonths: num(d.graceMonths, 0, 120) ?? 0,
    bonus: (Array.isArray(d.bonus) ? d.bonus : []).slice(0, 6).map((b) => ({ label: str(b?.label, 60), value: str(b?.value, 160) })).filter((b) => b.label && b.value),
    asks: (Array.isArray(d.asks) ? d.asks : []).slice(0, 6).map((a) => str(a, 200)).filter(Boolean),
  };
}
