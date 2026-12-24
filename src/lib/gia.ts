/**
 * Giá dự án tách riêng CĂN HỘ và THẤP TẦNG (lỗi S4: không trộn 2 loại trong cùng một con số).
 * Ưu tiên ô nhập trong CMS (giaCanHo, giaThapTang); để trống thì đọc từ bảng "Thông số chi tiết" trong hồ sơ.
 * Không đọc được thì trả về rỗng, giao diện hiện "Đang cập nhật". Không tự suy ra giá.
 */
import type { CollectionEntry } from 'astro:content';
import { fmtNum } from './cashflow';
import { TAM_TIEN, tamTienOf, type TamTien } from './labels';

type DuAn = CollectionEntry<'du-an'>;
export type LoaiGia = 'canHo' | 'thapTang';
export const LOAI_GIA_LABEL: Record<LoaiGia, string> = { canHo: 'Căn hộ', thapTang: 'Thấp tầng' };
export interface KhoangGia { tu: number; den: number }

const THAP_RE = /thấp tầng|liền kề|shophouse|biệt thự|nhà phố|song lập|đơn lập|dinh thự|villa|townhouse|đất nền|(^|[\s/])(lk|sh|bt)(?=$|[\s/])/i;
const CAN_HO_RE = /cao tầng|chung cư|căn hộ|studio|duplex|penthouse|\d\s*pn|(^|\s)cc(?=$|\s)/i;
export const laThapTang = (label: string) => THAP_RE.test(label) && !/shophouse khối đế|sky villa/i.test(label);

const dong = (body: string | undefined, ten: string) => {
  for (const l of (body ?? '').split(/\r?\n/)) {
    const m = l.match(/^\|\s*\*\*([^*]+)\*\*\s*\|\s*(.+?)\s*\|\s*$/);
    if (m && m[1].trim() === ten) return m[2];
  }
  return '';
};
const khoang = (s: string): KhoangGia | null => {
  const n = [...s.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => parseFloat(m[0].replace(',', '.'))).filter((x) => x > 0);
  return n.length ? { tu: Math.min(...n.slice(0, 2)), den: Math.max(...n.slice(0, 2)) } : null;
};

export interface LoaiCan { label: string; loai: LoaiGia; tong: KhoangGia }
/** Các dòng sản phẩm và tổng tiền (tỷ) ghi trong hồ sơ: "2PN: 3,3–5,2 tỷ; Thấp tầng: 18–80+ tỷ" */
export function cacLoaiCan(p: DuAn): LoaiCan[] {
  const chiThap = p.data.types.every((t) => t !== 'Chung cư');
  let truoc: LoaiGia = 'canHo';
  return dong(p.body, 'Tổng tiền dự kiến')
    .replace(/\([^)]*\)/g, '')
    .split(/[;·]/)
    .flatMap((seg) => {
      const i = seg.indexOf(':');
      if (i < 0) return [];
      const label = seg.slice(0, i).trim();
      const tong = khoang(seg.slice(i + 1));
      if (!tong) return [];
      // Nhãn không nói rõ loại ("Căn góc 105–138m²", "180–247m²") thì theo loại của dòng ngay trước
      const loai: LoaiGia = chiThap || laThapTang(label) ? 'thapTang' : CAN_HO_RE.test(label) || /sky villa/i.test(label) ? 'canHo' : truoc;
      truoc = loai;
      return [{ label: label.replace(/^CC\s+/i, ''), loai, tong }];
    });
}

/** Tổng tiền (tỷ) thấp nhất – cao nhất của từng loại, gộp từ các dòng sản phẩm trong hồ sơ. */
export function tongTheoLoai(p: DuAn): Partial<Record<LoaiGia, KhoangGia>> {
  const out: Partial<Record<LoaiGia, KhoangGia>> = {};
  for (const { loai, tong } of cacLoaiCan(p)) {
    const k = out[loai];
    out[loai] = k ? { tu: Math.min(k.tu, tong.tu), den: Math.max(k.den, tong.den) } : { ...tong };
  }
  return out;
}

/** Giá hiện trên bản đồ Hub, lấy từ hồ sơ (anh chốt 23/12/2026): dòng đủ loại cho thẻ và ô thông tin, chữ ngắn cho ghim. */
export function giaBanDo(p: DuAn): { priceRange: string; priceTag: string } {
  const tong = tongTheoLoai(p);
  const loai = (['canHo', 'thapTang'] as const).filter((l) => tong[l]);
  const { priceFrom: tu, priceTo: den } = p.data;
  if (!loai.length) {
    const gia = tu != null ? fmtKhoang({ tu, den: den ?? tu }, ' tỷ') : '';
    return { priceRange: gia || 'Đang cập nhật', priceTag: gia || 'Đang cập nhật' };
  }
  return {
    priceRange: loai.map((l) => `${LOAI_GIA_LABEL[l]} ${tong[l]!.tu === tong[l]!.den ? 'từ ' : ''}${fmtKhoang(tong[l]!, ' tỷ')}`).join(' · '),
    priceTag: loai.length === 1 ? fmtKhoang(tong[loai[0]]!, ' tỷ') : `Từ ${fmtNum(Math.min(...loai.map((l) => tong[l]!.tu)))} tỷ`,
  };
}

/** Đơn giá tr/m² theo từng loại. Dự án có cả 2 loại mà hồ sơ chỉ ghi 1 khoảng không rõ loại thì để ở `chung`. */
export function giaTheoLoai(p: DuAn): Partial<Record<LoaiGia | 'chung', KhoangGia>> {
  const d = p.data;
  const out: Partial<Record<LoaiGia | 'chung', KhoangGia>> = {};
  if (d.giaCanHo) out.canHo = { tu: d.giaCanHo.m2Tu, den: d.giaCanHo.m2Den };
  if (d.giaThapTang) out.thapTang = { tu: d.giaThapTang.m2Tu, den: d.giaThapTang.m2Den };
  if (out.canHo || out.thapTang) return out;

  const coCanHo = d.types.includes('Chung cư');
  const coThap = d.types.some((t) => t !== 'Chung cư');
  for (const seg of dong(p.body, 'Đơn giá tham chiếu').split('·')) {
    const k = khoang(seg.replace(/\([^)]*\)/g, ''));
    if (!k) continue;
    const nhan = seg.includes(':') ? seg.slice(0, seg.indexOf(':')) : (seg.match(/\((cao tầng|thấp tầng)\)/i)?.[1] ?? '');
    let loai: LoaiGia | 'chung';
    if (nhan && THAP_RE.test(nhan)) loai = 'thapTang';
    else if (nhan && CAN_HO_RE.test(nhan)) loai = 'canHo';
    else if (!coThap) loai = 'canHo';
    else if (!coCanHo) loai = 'thapTang';
    else {
      const ds = new Set(cacLoaiCan(p).map((x) => x.loai));
      loai = ds.size === 1 ? [...ds][0] : 'chung';
    }
    out[loai] ??= k;
  }
  if (!out.canHo && !out.thapTang && !out.chung && d.pricePerM2) {
    out[!coThap ? 'canHo' : !coCanHo ? 'thapTang' : 'chung'] = { tu: d.pricePerM2, den: d.pricePerM2 };
  }
  return out;
}

export const fmtKhoang = (k: KhoangGia, donVi = ' tr/m²') => `${fmtNum(k.tu)}${k.den > k.tu ? `–${fmtNum(k.den)}` : ''}${donVi}`;
/** Một dòng giá kèm loại, ưu tiên căn hộ: { nhan: 'Căn hộ', gia: '58–83 tr/m²' } */
export function giaChinh(p: DuAn): { nhan: string; gia: string } | null {
  const g = giaTheoLoai(p);
  const l = g.canHo ? 'canHo' : g.thapTang ? 'thapTang' : null;
  if (l) return { nhan: LOAI_GIA_LABEL[l], gia: fmtKhoang(g[l]!) };
  return g.chung ? { nhan: '', gia: fmtKhoang(g.chung) } : null;
}

/** Căn đại diện của dự án ở một tầm tiền (tỷ): đúng dòng sản phẩm có giá nằm trong tầm đó, không có thì null. */
export function canTheoTam(p: DuAn, tam: TamTien): { label: string; gia: number; loai: LoaiGia } | null {
  const mau = p.data.sampleUnitPrice;
  if (mau != null && tamTienOf(mau) === tam) return { label: 'Căn 2PN', gia: mau, loai: 'canHo' };
  const giua = (k: KhoangGia) => Math.round(((k.tu + k.den) / 2) * 10) / 10;
  const ds = cacLoaiCan(p);
  const hop = ds.filter((x) => x.loai === 'canHo' && tamTienOf(giua(x.tong)) === tam);
  const c = hop.find((x) => /2pn/i.test(x.label)) ?? hop[hop.length - 1];
  if (c) return { label: `Căn ${c.label}`, gia: giua(c.tong), loai: 'canHo' };
  // Thấp tầng: khoảng giá rất rộng nên lấy mức thấp nhất
  const t = ds.find((x) => x.loai === 'thapTang' && tamTienOf(x.tong.tu) === tam);
  return t ? { label: `${t.label}, từ`, gia: t.tong.tu, loai: 'thapTang' } : null;
}

/** Các tầm giá của dự án: theo "Giá từ"; dự án đã chấm có thêm tầm của căn đại diện. Bộ lọc Tra cứu và gợi ý trang chủ dùng chung để khớp nhau. */
export const tamGiaCua = (p: DuAn): TamTien[] =>
  TAM_TIEN.filter((t) => (p.data.priceFrom != null && tamTienOf(p.data.priceFrom) === t) || (!!p.data.gates && !!canTheoTam(p, t)));
