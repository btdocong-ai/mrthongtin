// Worker nội bộ: phục vụ trang đăng ảnh + nhận file WebP đã xử lý và ghi vào bucket R2.
// Bảo vệ 2 lớp: Cloudflare Access chặn ở cửa, Worker tự kiểm chữ ký JWT của Access.
import PAGE from './page.html';
import DAU from '../../../public/assets/logo/dau-hieu-dong-dau-anh.png';

const FOLDERS = ['du-an', 'thuc-dia', 'goc-nhin'];
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BYTES = 15 * 1024 * 1024;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    const who = await verifyAccess(req, env);
    if (!who) return text('Không có quyền truy cập.', 403);

    // Chặn gọi chéo từ trang khác (CSRF): yêu cầu ghi phải đến từ chính trang này.
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const origin = req.headers.get('Origin');
      if (origin !== url.origin) return text('Sai nguồn gửi.', 403);
    }

    if (req.method === 'GET' && url.pathname === '/') {
      return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEC } });
    }
    if (req.method === 'GET' && url.pathname === '/dau.png') {
      return new Response(DAU, { headers: { 'content-type': 'image/png', 'cache-control': 'private, max-age=3600' } });
    }
    if (url.pathname === '/api/exists' && req.method === 'GET') {
      const key = keyFrom(url);
      if (!key) return json({ error: 'Thư mục hoặc tên file không hợp lệ.' }, 400);
      const head = await env.MEDIA.head(key);
      return json({ exists: !!head, key });
    }
    if (url.pathname === '/api/upload' && req.method === 'PUT') {
      const key = keyFrom(url);
      if (!key) return json({ error: 'Thư mục hoặc tên file không hợp lệ.' }, 400);
      if (req.headers.get('content-type') !== 'image/webp') return json({ error: 'Chỉ nhận ảnh WebP.' }, 415);
      const len = Number(req.headers.get('content-length') || 0);
      if (len > MAX_BYTES) return json({ error: 'Ảnh quá lớn.' }, 413);

      const body = await req.arrayBuffer();
      if (body.byteLength === 0 || body.byteLength > MAX_BYTES) return json({ error: 'Ảnh rỗng hoặc quá lớn.' }, 413);
      if (!isWebp(new Uint8Array(body, 0, Math.min(12, body.byteLength)))) return json({ error: 'File không phải WebP.' }, 415);

      const overwrite = url.searchParams.get('overwrite') === '1';
      if (!overwrite && (await env.MEDIA.head(key))) return json({ error: 'Đã có ảnh trùng tên.', exists: true }, 409);

      await env.MEDIA.put(key, body, {
        httpMetadata: { contentType: 'image/webp', cacheControl: 'public, max-age=2592000' },
        customMetadata: { uploadedBy: who, uploadedAt: new Date().toISOString() },
      });
      return json({ ok: true, key, url: `${env.PUBLIC_BASE}/${key}`, bytes: body.byteLength });
    }
    return text('Không tìm thấy.', 404);
  },
};

const SEC = {
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
};

function keyFrom(url) {
  const folder = url.searchParams.get('folder') || '';
  const name = url.searchParams.get('name') || '';
  if (!FOLDERS.includes(folder) || !NAME_RE.test(name) || name.length > 100) return null;
  return `${folder}/${name}.webp`;
}

function isWebp(b) {
  const s = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  return b.length >= 12 && s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP';
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const text = (t, status) => new Response(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8', ...SEC } });

// ---- Kiểm JWT của Cloudflare Access (RS256, khoá công khai từ <team>/cdn-cgi/access/certs) ----
let certCache = { at: 0, keys: [] };

async function verifyAccess(req, env) {
  const team = (env.ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const aud = env.ACCESS_AUD || '';
  if (!team || !aud) return null; // chưa cấu hình → đóng cửa
  const token = req.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  try {
    const [h, p, s] = token.split('.');
    const header = JSON.parse(b64urlText(h));
    const payload = JSON.parse(b64urlText(p));
    if (header.alg !== 'RS256') return null;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now) return null;
    if (payload.iss !== `https://${team}`) return null;
    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud)) return null;

    const jwk = await findKey(team, header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(s), new TextEncoder().encode(`${h}.${p}`));
    return ok ? payload.email || payload.sub || 'access' : null;
  } catch {
    return null;
  }
}

async function findKey(team, kid) {
  const fresh = Date.now() - certCache.at < 3600_000;
  let k = fresh && certCache.keys.find((x) => x.kid === kid);
  if (k) return k;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) return null;
  certCache = { at: Date.now(), keys: (await r.json()).keys || [] };
  return certCache.keys.find((x) => x.kid === kid) || null;
}

function b64urlBytes(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
const b64urlText = (s) => new TextDecoder().decode(b64urlBytes(s));
