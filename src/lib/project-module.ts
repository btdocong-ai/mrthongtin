/**
 * Trích xuất & chuẩn hoá dữ liệu chi tiết dự án từ frontmatter + bảng Markdown
 * để cấp dữ liệu động cho module 5 Tab, bảng so sánh 3 dự án và modal tài chính.
 */
import type { DuAn } from './data';
import { STATUS_LABEL } from './labels';
import { fmtNum } from './cashflow';

export type UnitKey = 'studio' | '1pn' | '2pn' | '3pn';

export interface UnitTypeDef {
  key: UnitKey;
  label: string;
  short: string;
}

export const UNIT_TYPE_DEFS: UnitTypeDef[] = [
  { key: 'studio', label: 'Studio', short: 'Studio' },
  { key: '1pn', label: '1PN / 1PN+', short: '1PN+' },
  { key: '2pn', label: '2PN / 2PN+', short: '2PN' },
  { key: '3pn', label: '3PN', short: '3PN' },
];

export interface ProductCard {
  label: string;
  areaBadge: string;
  priceText: string;
  note: string;
  highlight?: boolean;
}

export interface PriceHistoryNode {
  period: string;
  price: string;
  note: string;
  highlight?: boolean;
}

export interface ProgressNode {
  statusLabel: string;
  state: 'done' | 'doing' | 'upcoming';
  title: string;
  desc: string;
}

export interface UnitSliderRange {
  min: number;
  max: number;
  def: number;
  label: string;
}

export interface CompareProjectDTO {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  khu: string;
  district: string;
  province: string;
  location: string;
  locationFull: string;
  priceFrom: string;
  priceFromNum: number | null;
  avgPrice: string;
  serviceFee: string;
  oldQuarter: string;
  threeDoors: string;
  units: Record<UnitKey, string>;
}

export interface ProjectModuleData {
  scaleMain: string;
  scaleSub: string;
  densityValue: string;
  densitySub: string;
  unitPriceMain: string;
  unitPriceSub: string;
  statusMain: string;
  statusSub: string;
  priceRangeMain: string;
  tradeType: string;
  legalText: string;
  handoverText: string;
  productCards: ProductCard[];
  productBadge: string;
  historyBadge: string;
  historyNodes: PriceHistoryNode[];
  amenitiesText: string;
  livingText: string;
  managementText: string;
  connectivityText: string;
  unitPrices: Record<UnitKey, string>;
  sliderRanges: Record<UnitKey, UnitSliderRange>;
  defaultUnitKey: UnitKey;
  availableUnitKeys: UnitKey[];
  progressNodes: ProgressNode[];
  introParagraphs: string[];
  detailMap: Record<string, string>;
}

const TABLE_HEADING_RE = /###\s*Thông số chi tiết\s*&\s*Phân tích tham chiếu[\s\S]*$/i;

/** Tách đoạn giới thiệu tay (trước bảng) và các cặp key-value trong bảng Markdown. */
export function parseBodyDetails(body = ''): {
  introParagraphs: string[];
  detailMap: Record<string, string>;
} {
  const detailMap: Record<string, string> = {};
  const rowRe = /^\|\s*\*\*([^*]+)\*\*\s*\|\s*(.+?)\s*\|$/gm;
  let m: RegExpExecArray | null;
  while ((m = rowRe.exec(body)) !== null) {
    detailMap[m[1].trim()] = m[2].trim();
  }

  const beforeTable = body.replace(TABLE_HEADING_RE, '').trim();
  const introParagraphs = beforeTable
    ? beforeTable
        .split(/\r?\n\r?\n+/)
        .map((s) => s.trim())
        .filter((s) => s && !s.startsWith('|') && !s.startsWith('### '))
    : [];

  return { introParagraphs, detailMap };
}

function splitSegments(str = ''): string[] {
  return str
    .split(/[;·\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseFirstNumRange(str: string): { min: number; max: number } | null {
  const cleaned = str
    .replace(/\d+(?:[.,]\d+)?\s*m²/gi, '')
    .replace(/\d+\s*PN\+?/gi, '')
    .replace(/\bGĐ\d+/gi, '')
    .replace(/\bT\d+/gi, '');
  const matches = cleaned.match(/\d+(?:[.,]\d+)?/g);
  if (!matches || !matches.length) return null;
  const nums = matches.map((n) => parseFloat(n.replace(',', '.'))).filter((n) => Number.isFinite(n) && n > 0 && n < 1000);
  if (!nums.length) return null;
  return { min: Math.min(...nums), max: Math.max(...nums) };
}

function normalizeUnitKey(rawLabel: string): UnitKey | null {
  const l = rawLabel.toLowerCase();
  if (/studio/.test(l)) return 'studio';
  if (/\b1pn|\b1\s*phòng/.test(l)) return '1pn';
  if (/\b2pn|\b2\s*phòng/.test(l)) return '2pn';
  if (/\b3pn|\b3\s*phòng/.test(l)) return '3pn';
  return null;
}

function parseColonPairs(str = ''): { label: string; value: string }[] {
  const result: { label: string; value: string }[] = [];
  for (const seg of splitSegments(str)) {
    const colonIdx = seg.indexOf(':');
    if (colonIdx === -1) continue;
    const label = seg.slice(0, colonIdx).trim();
    const value = seg.slice(colonIdx + 1).trim();
    if (label && value) result.push({ label, value });
  }
  return result;
}

function fmtPriceRangeCompact(raw: string): string {
  return raw
    .replace(/\s*\(đã tính[^)]*\)/gi, '')
    .replace(/\s*\(tham chiếu[^)]*\)/gi, '')
    .replace(/\s*–\s*/g, '–')
    .replace(/\s*-\s*/g, '–')
    .trim();
}

function shortProjectName(name: string): string {
  if (name.length <= 22) return name;
  return name
    .replace(/Square$/i, 'Sq.')
    .replace(/Residences$/i, 'Res.')
    .replace(/Vinhomes\s+/i, 'VH ')
    .replace(/Masteri\s+/i, 'Masteri ')
    .replace(/Smart City/i, 'SC');
}

function parseUnitPrices(
  priceStr: string,
  fmUnits: DuAn['data']['units'],
): Record<UnitKey, string> {
  const out: Record<UnitKey, string> = {
    studio: '—',
    '1pn': '—',
    '2pn': '—',
    '3pn': '—',
  };

  // Ưu tiên chuỗi tổng tiền dự kiến từ bảng chi tiết
  for (const pair of parseColonPairs(priceStr)) {
    const l = pair.label.toLowerCase();
    // Hỗ trợ nhãn gộp như "1PN/Studio"
    if (/studio/.test(l) && /\b1pn/.test(l)) {
      const val = fmtPriceRangeCompact(pair.value);
      if (out.studio === '—') out.studio = val;
      if (out['1pn'] === '—') out['1pn'] = val;
      continue;
    }
    const key = normalizeUnitKey(pair.label);
    if (key && out[key] === '—') {
      out[key] = fmtPriceRangeCompact(pair.value);
    }
  }

  // Fallback sang mảng units trong frontmatter nếu còn thiếu
  for (const u of fmUnits || []) {
    const key = normalizeUnitKey(u.type);
    if (key && out[key] === '—') {
      const totalTy = (u.area * u.pricePerM2) / 1000;
      out[key] = `~${fmtNum(totalTy, 2)} tỷ`;
    }
  }

  return out;
}

function parseScaleDisplay(scaleFull: string, areaFm: string): { main: string; sub: string } {
  if (areaFm) {
    const rest = scaleFull
      .replace(areaFm, '')
      .replace(/^[\s;,–-]+/, '')
      .replace(/mật độ[^;]*/i, '')
      .replace(/[;\s]+$/, '')
      .trim();
    return {
      main: areaFm,
      sub: rest || (scaleFull !== areaFm ? scaleFull : 'Đang cập nhật'),
    };
  }
  if (scaleFull) {
    const parts = scaleFull.split(';').map((s) => s.trim()).filter(Boolean);
    return {
      main: parts[0].length <= 24 ? parts[0] : '—',
      sub: parts[0].length <= 24 ? (parts.slice(1).join(' · ') || '—') : scaleFull,
    };
  }
  return { main: '—', sub: 'Đang cập nhật' };
}

function parseUnitPriceDisplay(rawUnitPrice: string, pricePerM2?: number): { main: string; sub: string } {
  if (rawUnitPrice) {
    const noteMatch = rawUnitPrice.match(/\(([^)]+)\)/);
    const firstPart = rawUnitPrice.split('·')[0].split('(')[0].replace(/^[^:]+:\s*/, '').trim();
    const restSegs = rawUnitPrice.split('·').slice(1).map((s) => s.replace(/\([^)]*\)/g, '').trim()).filter(Boolean);
    const mainClean = firstPart.length <= 22 ? firstPart.replace(/\s*–\s*/g, '–') : (pricePerM2 ? `${fmtNum(pricePerM2)} tr/m²` : '—');
    const subParts: string[] = [];
    if (restSegs.length) subParts.push(restSegs.join(' · '));
    if (noteMatch) subParts.push(noteMatch[1].trim());
    return {
      main: mainClean || '—',
      sub: subParts.join(' · ') || 'Giá tham chiếu',
    };
  }
  if (pricePerM2) {
    return { main: `${fmtNum(pricePerM2)} tr/m²`, sub: 'Giá trung bình tham chiếu' };
  }
  return { main: '—', sub: 'Đang cập nhật' };
}

function parseTradeType(loaiGia: string, statusFallback: string): string {
  if (!loaiGia) return statusFallback || '—';
  const parenMatch = loaiGia.match(/\(([^)]+)\)/);
  if (parenMatch) return parenMatch[1].trim();
  return loaiGia.trim();
}

function buildProductCards(areaStr: string, priceStr: string, fmUnits: DuAn['data']['units']): { cards: ProductCard[]; badge: string } {
  const areaPairs = parseColonPairs(areaStr);
  const pricePairs = parseColonPairs(priceStr);

  // Ghi chú ngắn trung tính theo loại sản phẩm
  const getHint = (lbl: string): string => {
    const l = lbl.toLowerCase();
    if (/studio/.test(l)) return 'Phù hợp người độc thân hoặc cho thuê';
    if (/1pn/.test(l)) return 'Linh hoạt cho gia đình trẻ / đầu tư';
    if (/2pn/.test(l)) return 'Thanh khoản cao, nhu cầu ở thực lớn';
    if (/3pn/.test(l)) return 'Không gian rộng cho gia đình đa thế hệ';
    if (/4pn|duplex|penthouse|sky/.test(l)) return 'Diện tích lớn, số lượng giới hạn';
    if (/shophouse|shop/.test(l)) return 'Khai thác kinh doanh & tích luỹ tài sản';
    if (/liền kề|lk/.test(l)) return 'Phù hợp ở kết hợp kinh doanh';
    if (/biệt thự|bt|dinh thự|villa/.test(l)) return 'Không gian riêng tư, phân khúc cao cấp';
    return 'Thông số tham chiếu từ dữ liệu dự án';
  };

  // Thử ghép theo từng cặp dòng tiền (giữ thứ tự gốc từ bảng Excel)
  const cards: ProductCard[] = [];
  const usedAreaIdx = new Set<number>();

  const findAreaFor = (label: string): string => {
    const targetKey = normalizeUnitKey(label);
    const lNorm = label.toLowerCase().replace(/\s+/g, '');
    // Khớp chuẩn loại căn hộ
    if (targetKey) {
      for (let i = 0; i < areaPairs.length; i++) {
        if (normalizeUnitKey(areaPairs[i].label) === targetKey) {
          usedAreaIdx.add(i);
          return areaPairs[i].value.replace(/\s*\([^)]*\)/g, '').trim();
        }
      }
    }
    // Khớp từ khóa thấp tầng
    for (let i = 0; i < areaPairs.length; i++) {
      if (usedAreaIdx.has(i)) continue;
      const aNorm = areaPairs[i].label.toLowerCase().replace(/\s+/g, '');
      if (
        aNorm === lNorm ||
        (lNorm.includes('liềnkề') && (aNorm.includes('liềnkề') || aNorm.includes('lk'))) ||
        (lNorm.includes('lk') && (aNorm.includes('liềnkề') || aNorm.includes('lk'))) ||
        (lNorm.includes('shophouse') && (aNorm.includes('shophouse') || aNorm.includes('sh'))) ||
        (lNorm.includes('biệtthự') && (aNorm.includes('biệtthự') || aNorm.includes('bt'))) ||
        (lNorm.includes('bt') && (aNorm.includes('biệtthự') || aNorm.includes('bt')))
      ) {
        usedAreaIdx.add(i);
        return areaPairs[i].value.replace(/\s*\([^)]*\)/g, '').trim();
      }
    }
    return '';
  };

  for (const pp of pricePairs.slice(0, 4)) {
    const areaBadge = findAreaFor(pp.label) || '—';
    const is2pn = /2pn/i.test(pp.label);
    cards.push({
      label: pp.label.replace(/^CC\s+/i, '').trim(),
      areaBadge,
      priceText: fmtPriceRangeCompact(pp.value),
      note: getHint(pp.label),
      highlight: is2pn,
    });
  }

  // Fallback nếu bảng không có cặp dấu ':' nhưng có frontmatter units
  if (!cards.length && fmUnits.length) {
    for (const u of fmUnits.slice(0, 4)) {
      const totalTy = (u.area * u.pricePerM2) / 1000;
      cards.push({
        label: u.type,
        areaBadge: `${fmtNum(u.area)} m²`,
        priceText: `~${fmtNum(totalTy, 2)} tỷ`,
        note: getHint(u.type),
        highlight: /2pn/i.test(u.type),
      });
    }
  }

  // Fallback cuối cùng: hiển thị nguyên văn cơ cấu diện tích nếu có
  if (!cards.length && areaStr) {
    cards.push({
      label: 'Cơ cấu sản phẩm',
      areaBadge: 'Tham chiếu',
      priceText: priceStr || 'Đang cập nhật',
      note: areaStr,
      highlight: true,
    });
  }

  const badge = cards.length > 0 ? `${cards.length} loại sản phẩm` : 'Đang cập nhật';
  return { cards, badge };
}

function parsePriceHistory(rawHistory: string): PriceHistoryNode[] {
  if (!rawHistory) return [];
  const parts = rawHistory.split('→').map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 1) {
    return [
      {
        period: 'Ghi nhận thị trường',
        price: rawHistory,
        note: 'Mốc dữ liệu hiện tại trong hệ thống',
        highlight: true,
      },
    ];
  }

  return parts.slice(0, 3).map((seg, idx, arr) => {
    const isLast = idx === arr.length - 1;
    const colonIdx = seg.indexOf(':');
    let period = idx === 0 ? 'Giai đoạn đầu' : isLast ? 'Hiện tại' : 'Giai đoạn giữa';
    let rest = seg;
    if (colonIdx !== -1) {
      period = seg.slice(0, colonIdx).trim();
      rest = seg.slice(colonIdx + 1).trim();
    }
    const parenMatch = rest.match(/\(([^)]+)\)/);
    const price = rest.replace(/\([^)]*\)/g, '').trim() || rest;
    const note = parenMatch ? parenMatch[1].trim() : isLast ? 'Mặt bằng giá cập nhật gần nhất' : 'Mốc giá lịch sử tham chiếu';
    return {
      period,
      price,
      note,
      highlight: isLast,
    };
  });
}

function parseProgressTimeline(p: DuAn): ProgressNode[] {
  const d = p.data;
  const nodes: ProgressNode[] = [];

  if (d.progress && d.progress.length > 0) {
    for (const item of d.progress) {
      const state: ProgressNode['state'] =
        item.percent >= 100 ? 'done' : item.percent > 0 ? 'doing' : 'upcoming';
      nodes.push({
        statusLabel:
          state === 'done'
            ? `Đã hoàn thành · ${item.percent}%`
            : state === 'doing'
            ? `Đang triển khai · ${item.percent}%`
            : `Kế hoạch · ${item.percent}%`,
        state,
        title: item.label,
        desc:
          state === 'done'
            ? 'Hạng mục đã hoàn thiện theo ghi nhận thực địa.'
            : state === 'doing'
            ? `Khối lượng thi công ước đạt ${item.percent}%.`
            : 'Chưa triển khai hoặc đang chuẩn bị mặt bằng.',
      });
    }
  } else {
    // Dữ liệu thực tế từ trạng thái & ghi chú (không bịa mốc công trường giả)
    const statusState: ProgressNode['state'] =
      d.status === 'giao' || d.status === 'het' ? 'done' : 'doing';
    nodes.push({
      statusLabel:
        d.status === 'giao'
          ? 'Đã bàn giao'
          : d.status === 'het'
          ? 'Đã bán hết'
          : d.status === 'sap'
          ? 'Sắp mở bán'
          : 'Đang mở bán',
      state: statusState,
      title: `Trạng thái hiện tại của ${d.name}`,
      desc:
        d.progressNote ||
        'Hồ sơ cơ bản đang được cập nhật. Chi tiết ảnh công trường sẽ bổ sung sau buổi đi thực địa.',
    });
  }

  if (d.progressNote && d.progress && d.progress.length > 0) {
    nodes.push({
      statusLabel: d.siteVisit
        ? `Đi xem thực địa · ${d.siteVisit.toLocaleDateString('vi-VN')}`
        : 'Ghi chú thực địa',
      state: 'doing',
      title: 'Nhật ký khảo sát trực tiếp',
      desc: d.progressNote,
    });
  }

  if (d.handover) {
    const isDone = /đã bàn giao|đã vận hành/i.test(d.handover) && d.status === 'giao';
    nodes.push({
      statusLabel: isDone ? 'Đã hoàn thành' : 'Mốc mục tiêu',
      state: isDone ? 'done' : 'upcoming',
      title: 'Bàn giao & Vận hành',
      desc: d.handover,
    });
  }

  return nodes;
}

/** Chuyển đổi DuAn -> DTO gọn nhẹ dùng cho bảng so sánh và Modal chọn dự án */
export function toCompareDTO(p: DuAn): CompareProjectDTO {
  const d = p.data;
  const { detailMap } = parseBodyDetails(p.body);
  const units = parseUnitPrices(detailMap['Tổng tiền dự kiến'] || '', d.units);
  const priceFromText = d.priceFrom != null ? `${fmtNum(d.priceFrom)} tỷ` : '—';
  const avgPriceText = d.pricePerM2 != null ? `${fmtNum(d.pricePerM2)} tr` : '—';
  const serviceFeeText = d.serviceFee != null ? `${d.serviceFee.toLocaleString('vi-VN')} đ` : '—';
  const oldQuarterText = d.commuteMinutes != null ? `${d.commuteMinutes} phút` : '—';
  const threeDoorsText = d.gates
    ? `${d.gates.phapLy} · ${d.gates.haTang} · ${d.gates.dongTien}`
    : 'Chưa chấm';

  return {
    id: d.slug,
    slug: d.slug,
    name: d.name,
    shortName: shortProjectName(d.name),
    khu: d.khu.id,
    district: d.district,
    province: d.province,
    location: d.district || d.province || '—',
    locationFull: [d.district, d.province].filter(Boolean).join(', ') || '—',
    priceFrom: priceFromText,
    priceFromNum: d.priceFrom ?? null,
    avgPrice: avgPriceText,
    serviceFee: serviceFeeText,
    oldQuarter: oldQuarterText,
    threeDoors: threeDoorsText,
    units,
  };
}

/** Xây dựng toàn bộ dữ liệu động cho module 5 Tab của trang chi tiết dự án */
export function buildProjectModuleData(p: DuAn): ProjectModuleData {
  const d = p.data;
  const { introParagraphs, detailMap } = parseBodyDetails(p.body);
  const scaleFull = d.scale || detailMap['Quy mô chi tiết'] || '';
  const scaleDisplay = parseScaleDisplay(scaleFull, d.area);
  const unitPriceDisplay = parseUnitPriceDisplay(detailMap['Đơn giá tham chiếu'] || '', d.pricePerM2);
  const tradeType = parseTradeType(detailMap['Loại giá'] || '', STATUS_LABEL[d.status]);
  const priceRangeMain =
    d.priceFrom != null
      ? `${fmtNum(d.priceFrom)}${d.priceTo && d.priceTo !== d.priceFrom ? ` – ${fmtNum(d.priceTo)}` : ''} tỷ`
      : 'Đang cập nhật';

  const { cards: productCards, badge: productBadge } = buildProductCards(
    detailMap['Cơ cấu diện tích'] || '',
    detailMap['Tổng tiền dự kiến'] || '',
    d.units,
  );

  const unitPrices = parseUnitPrices(detailMap['Tổng tiền dự kiến'] || '', d.units);
  const availableUnitKeys = UNIT_TYPE_DEFS.map((u) => u.key).filter((k) => unitPrices[k] !== '—');
  const defaultUnitKey: UnitKey = availableUnitKeys.includes('2pn')
    ? '2pn'
    : availableUnitKeys[0] || '2pn';

  // Dải thanh trượt tài chính lấy từ dữ liệu thật của từng loại căn (hoặc priceFrom–priceTo của dự án)
  const fallbackMin = d.priceFrom ?? 2;
  const fallbackMax = d.priceTo && d.priceTo > fallbackMin ? d.priceTo : fallbackMin + 3;
  const sliderRanges = {} as Record<UnitKey, UnitSliderRange>;
  for (const def of UNIT_TYPE_DEFS) {
    const raw = unitPrices[def.key];
    const parsed = raw !== '—' ? parseFirstNumRange(raw) : null;
    const min = parsed ? parsed.min : fallbackMin;
    const max = parsed ? (parsed.max > parsed.min ? parsed.max : +(parsed.min + 1).toFixed(1)) : fallbackMax;
    const defVal = +(((min + max) / 2).toFixed(2));
    sliderRanges[def.key] = {
      min,
      max,
      def: defVal,
      label: `${fmtNum(min, 1)} – ${fmtNum(max, 1)} tỷ`,
    };
  }

  return {
    scaleMain: scaleDisplay.main,
    scaleSub: scaleDisplay.sub,
    densityValue: d.density || '—',
    densitySub: scaleFull && /mật độ/i.test(scaleFull) ? 'Theo thông số quy hoạch' : 'Mật độ xây dựng toàn khu',
    unitPriceMain: unitPriceDisplay.main,
    unitPriceSub: unitPriceDisplay.sub,
    statusMain: STATUS_LABEL[d.status],
    statusSub: tradeType,
    priceRangeMain,
    tradeType,
    legalText: d.legal || 'Đang cập nhật',
    handoverText: d.handover || 'Đang cập nhật',
    productCards,
    productBadge,
    historyBadge: detailMap['Xu hướng giá hiện tại'] || 'Đang cập nhật xu hướng',
    historyNodes: parsePriceHistory(detailMap['Biến động giá (2–5 năm)'] || ''),
    amenitiesText: detailMap['Tiện ích nổi bật'] || '',
    livingText: detailMap['Môi trường sống'] || '',
    managementText:
      detailMap['Ban quản lý & Phí dịch vụ'] ||
      (d.serviceFee ? `Phí dịch vụ: ${d.serviceFee.toLocaleString('vi-VN')} đ/m²/tháng` : ''),
    connectivityText: detailMap['Kết nối đi lại'] || '',
    unitPrices,
    sliderRanges,
    defaultUnitKey,
    availableUnitKeys: availableUnitKeys.length ? availableUnitKeys : UNIT_TYPE_DEFS.map((u) => u.key),
    progressNodes: parseProgressTimeline(p),
    introParagraphs,
    detailMap,
  };
}
