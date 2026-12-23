/**
 * Trích xuất & chuẩn hoá dữ liệu chi tiết dự án từ frontmatter + bảng Markdown
 * + dữ liệu tiến độ chuẩn timeline v4 (src/data/tien-do-du-an.json)
 * để cấp dữ liệu động cho module 5 Tab, bảng so sánh 3 dự án và modal tài chính.
 */
import type { DuAn } from './data';
import { STATUS_LABEL } from './labels';
import { fmtNum } from './cashflow';
import { giaTheoLoai, fmtKhoang } from './gia';
import {
  getTimelineBySlug,
  parseProsCons,
  safeExternalUrl,
  isImageMediaUrl,
  isVideoMediaUrl,
  type MilestoneStatus,
  type ConstructionDetails,
} from './timeline-data';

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
  period: string;
  status: MilestoneStatus;
  statusLabel: string;
  state: 'done' | 'doing' | 'upcoming';
  title: string;
  desc: string;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'link' | '';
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
  /** Đơn giá tách riêng: căn hộ và thấp tầng, không trộn thành một số trung bình */
  aptPrice: string;
  lowPrice: string;
  serviceFee: string;
  oldQuarter: string;
  threeDoors: string;
  prosCons: string;
  needsFieldVerification: boolean;
  csvStatusConflict: string;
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
  constructionDetails?: ConstructionDetails;
  timelineCurrentStatus: string;
  timelineHandoverTarget: string;
  timelineUpdatedAt: string;
  timelineSourceNote: string;
  sourceUrls: string[];
  needsFieldVerification: boolean;
  hasTimelineMatch: boolean;
  csvStatusConflict: string;
  prosConsRaw: string;
  prosConsParsed: { pro: string; con: string };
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
  const nums = matches
    .map((n) => parseFloat(n.replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n > 0 && n < 1000);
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

  for (const pair of parseColonPairs(priceStr)) {
    const l = pair.label.toLowerCase();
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
    const restSegs = rawUnitPrice
      .split('·')
      .slice(1)
      .map((s) => s.replace(/\([^)]*\)/g, '').trim())
      .filter(Boolean);
    const mainClean =
      firstPart.length <= 22
        ? firstPart.replace(/\s*–\s*/g, '–')
        : pricePerM2
        ? `${fmtNum(pricePerM2)} tr/m²`
        : '—';
    const subParts: string[] = [];
    const nhan = rawUnitPrice.match(/^([^:·(]+):/)?.[1].trim();
    if (nhan) subParts.push(nhan === 'CC' ? 'Căn hộ' : nhan);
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

function buildProductCards(
  areaStr: string,
  priceStr: string,
  fmUnits: DuAn['data']['units'],
): { cards: ProductCard[]; badge: string } {
  const areaPairs = parseColonPairs(areaStr);
  const pricePairs = parseColonPairs(priceStr);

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

  const cards: ProductCard[] = [];
  const usedAreaIdx = new Set<number>();

  const findAreaFor = (label: string): string => {
    const targetKey = normalizeUnitKey(label);
    const lNorm = label.toLowerCase().replace(/\s+/g, '');
    if (targetKey) {
      for (let i = 0; i < areaPairs.length; i++) {
        if (normalizeUnitKey(areaPairs[i].label) === targetKey) {
          usedAreaIdx.add(i);
          return areaPairs[i].value.replace(/\s*\([^)]*\)/g, '').trim();
        }
      }
    }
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
    const note = parenMatch
      ? parenMatch[1].trim()
      : isLast
      ? 'Mặt bằng giá cập nhật gần nhất'
      : 'Mốc giá lịch sử tham chiếu';
    return {
      period,
      price,
      note,
      highlight: isLast,
    };
  });
}

/** Chuẩn hoá chuỗi ngày ISO (YYYY-MM-DD) sang định dạng Việt Nam dd/mm/yyyy. */
function formatDateVN(raw?: string): string {
  if (!raw) return '';
  const s = raw.trim();
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1]}`;
  }
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    return `${dmy[1].padStart(2, '0')}/${dmy[2].padStart(2, '0')}/${dmy[3]}`;
  }
  return s;
}

function statusToState(status: MilestoneStatus): 'done' | 'doing' | 'upcoming' {
  if (status === 'completed') return 'done';
  if (status === 'active') return 'doing';
  return 'upcoming';
}

function statusToLabel(status: MilestoneStatus): string {
  if (status === 'completed') return 'Đã hoàn thành';
  if (status === 'active') return 'Đang triển khai';
  return 'Dự kiến';
}

function buildProgressNodes(p: DuAn): ProgressNode[] {
  const d = p.data;
  const tl = getTimelineBySlug(d.slug);

  // Ưu tiên 100% milestones chuẩn từ tien-do-199-du-an-chuan-timeline-v4.json (không bịa thêm)
  if (tl && tl.milestones.length > 0) {
    return tl.milestones.map((ms) => {
      const safeUrl = safeExternalUrl(ms.mediaUrl);
      const mediaType: ProgressNode['mediaType'] = !safeUrl
        ? ''
        : isImageMediaUrl(safeUrl)
        ? 'image'
        : isVideoMediaUrl(safeUrl)
        ? 'video'
        : 'link';
      const state = statusToState(ms.status);
      return {
        period: ms.period,
        status: ms.status,
        statusLabel: `${ms.period} · ${statusToLabel(ms.status)}`,
        state,
        title: ms.title,
        desc: ms.detail,
        mediaUrl: safeUrl,
        mediaType,
      };
    });
  }

  // Fallback nếu slug chưa có trong file JSON
  if (d.progress && d.progress.length > 0) {
    return d.progress.map((item) => {
      const status: MilestoneStatus =
        item.percent >= 100 ? 'completed' : item.percent > 0 ? 'active' : 'upcoming';
      return {
        period: `${item.percent}%`,
        status,
        statusLabel: `${statusToLabel(status)} · ${item.percent}%`,
        state: statusToState(status),
        title: item.label,
        desc: d.progressNote || '',
        mediaUrl: '',
        mediaType: '',
      };
    });
  }

  return [];
}

/** Chuyển đổi DuAn -> DTO gọn nhẹ dùng cho bảng so sánh và Modal chọn dự án */
export function toCompareDTO(p: DuAn): CompareProjectDTO {
  const d = p.data;
  const tl = getTimelineBySlug(d.slug);
  const { detailMap } = parseBodyDetails(p.body);
  const units = parseUnitPrices(detailMap['Tổng tiền dự kiến'] || '', d.units);
  const priceFromText = d.priceFrom != null ? `${fmtNum(d.priceFrom)} tỷ` : '—';
  const g = giaTheoLoai(p);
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
    aptPrice: g.canHo ? fmtKhoang(g.canHo, ' tr') : g.chung ? `${fmtKhoang(g.chung, ' tr')} (chưa tách loại)` : '—',
    lowPrice: g.thapTang ? fmtKhoang(g.thapTang, ' tr') : '—',
    serviceFee: serviceFeeText,
    oldQuarter: oldQuarterText,
    threeDoors: threeDoorsText,
    prosCons: tl?.prosCons || '—',
    needsFieldVerification: tl?.needsFieldVerification ?? true,
    csvStatusConflict: tl?.csvStatusConflict || '',
    units,
  };
}

/** Xây dựng toàn bộ dữ liệu động cho module 5 Tab của trang chi tiết dự án */
export function buildProjectModuleData(p: DuAn): ProjectModuleData {
  const d = p.data;
  const tl = getTimelineBySlug(d.slug);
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

  const fallbackMin = d.priceFrom ?? 2;
  const fallbackMax = d.priceTo && d.priceTo > fallbackMin ? d.priceTo : fallbackMin + 3;
  const sliderRanges = {} as Record<UnitKey, UnitSliderRange>;
  for (const def of UNIT_TYPE_DEFS) {
    const raw = unitPrices[def.key];
    const parsed = raw !== '—' ? parseFirstNumRange(raw) : null;
    const min = parsed ? parsed.min : fallbackMin;
    const max = parsed ? (parsed.max > parsed.min ? parsed.max : +(parsed.min + 1).toFixed(1)) : fallbackMax;
    const defVal = +((min + max) / 2).toFixed(2);
    sliderRanges[def.key] = {
      min,
      max,
      def: defVal,
      label: `${fmtNum(min, 1)} – ${fmtNum(max, 1)} tỷ`,
    };
  }

  const safeSources = (tl?.sourceUrls || []).map(safeExternalUrl).filter(Boolean);
  const prosConsRaw = tl?.prosCons || '';
  const prosConsParsed = parseProsCons(prosConsRaw);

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
    handoverText: tl?.handoverTarget || d.handover || 'Đang cập nhật',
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
    progressNodes: buildProgressNodes(p),
    constructionDetails: tl?.constructionDetails,
    timelineCurrentStatus: tl?.currentStatus || '',
    timelineHandoverTarget: tl?.handoverTarget || '',
    timelineUpdatedAt: formatDateVN(tl?.updatedAt),
    timelineSourceNote: tl?.sourceNote || '',
    sourceUrls: safeSources,
    needsFieldVerification: tl?.needsFieldVerification ?? true,
    hasTimelineMatch: Boolean(tl),
    csvStatusConflict: tl?.csvStatusConflict || '',
    prosConsRaw,
    prosConsParsed,
    introParagraphs,
    detailMap,
  };
}
