/**
 * Ảnh bìa theo nhãn cho bài phân tích dự án (gói "khoi-bai-viet", đặc tả 20/12/2026).
 * Bài gắn nhãn So sánh / Điểm trừ / Bảng giá dùng chung 3 ảnh SVG, không cần tải ảnh riêng từng bài.
 * Nguồn gốc 3 ảnh: src/assets/anh-bia/*.svg. Trên trang, mỗi ảnh chỉ nhúng 1 lần (AnhBiaSprite),
 * từng thẻ gọi lại bằng <use> nên nhẹ HTML và vẫn dùng đúng font Plus Jakarta Sans của trang.
 */
import soSanhSvg from '@/assets/anh-bia/so-sanh.svg?raw';
import diemTruSvg from '@/assets/anh-bia/diem-tru.svg?raw';
import bangGiaSvg from '@/assets/anh-bia/bang-gia.svg?raw';

export const NHAN = ['diem-tru', 'so-sanh', 'bang-gia'] as const;
export type Nhan = (typeof NHAN)[number];

/** Tên nhãn, màu nhãn (chữ trắng) và màu chấm trên thanh lọc, theo bảng nhãn trong bai-viet.json */
export const NHAN_INFO: Record<Nhan, { ten: string; mau: string; cham: string }> = {
  'diem-tru': { ten: 'Điểm trừ', mau: '#B4472B', cham: '#B4472B' },
  'so-sanh': { ten: 'So sánh', mau: '#0F172A', cham: '#475569' },
  'bang-gia': { ten: 'Bảng giá', mau: '#C89B2B', cham: '#C89B2B' },
};

/** `kind` của bài → nhãn có ảnh bìa riêng (kind khác như phân tích, case study thì không) */
export const nhanOf = (kind: string): Nhan | null => ((NHAN as readonly string[]).includes(kind) ? (kind as Nhan) : null);

const RAW: Record<Nhan, string> = { 'so-sanh': soSanhSvg, 'diem-tru': diemTruSvg, 'bang-gia': bangGiaSvg };

/** Ruột SVG để đặt trong <symbol>: bỏ thẻ svg gốc, metadata C2PA (chiếm ~80% dung lượng), ô số điểm; id thêm tiền tố */
function ruot(nhan: Nhan) {
  let s = RAW[nhan]
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');
  // Số điểm trừ thay theo từng bài: vẽ riêng ở AnhBia.astro, nên gỡ khỏi ảnh dùng chung
  if (nhan === 'diem-tru') s = s.replace(/<text [^>]*>\s*<tspan id="so-diem">[^<]*<\/tspan>\s*<\/text>/, '');
  return s
    .replace(/\bid="([\w-]+)"/g, `id="ptt-${nhan}-$1"`)
    .replace(/url\(#([\w-]+)\)/g, `url(#ptt-${nhan}-$1)`);
}

export const SYMBOLS = Object.fromEntries(NHAN.map((n) => [n, ruot(n)])) as Record<Nhan, string>;

/** Vị trí số trong vòng tròn cam đất của ảnh Điểm trừ (khớp diem-tru.svg gốc) */
export const SO_DIEM = { x: 80, y: 86, size: 28 } as const;

/** Số điểm trừ có sẵn ảnh chia sẻ (PNG) riêng; chạy tools/anh-bia/tao-og.mjs khi cần thêm số */
export const OG_SO_DIEM = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Ảnh chia sẻ mạng xã hội (PNG 1200×630, vì Facebook/Zalo không hiển thị SVG) theo nhãn */
export function anhBiaOg(nhan: Nhan, soDiem?: number) {
  const n = nhan === 'diem-tru' && soDiem && OG_SO_DIEM.includes(soDiem) ? `-${soDiem}` : '';
  return `/assets/anh-bia/og-${nhan}${n}.png`;
}
