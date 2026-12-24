/** Đọc dữ liệu từ content collections, có sẵn sắp xếp và giải tham chiếu. */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { routes, type KhuSlug } from './routes';
import settings from '@/data/settings.json';
import { quickCashflow, thueUocTinh } from './cashflow-v3';
import { isExcludedSlug } from './timeline-data';

export type DuAn = CollectionEntry<'du-an'>;
export type KhuVuc = CollectionEntry<'khu-vuc'>;
export type HaTang = CollectionEntry<'ha-tang'>;
export type GocNhin = CollectionEntry<'goc-nhin'>;
export type BaiPhanTich = CollectionEntry<'bai-phan-tich'>;

const byDateDesc = <T extends { data: { date: Date } }>(a: T, b: T) => b.data.date.getTime() - a.data.date.getTime();

export const getKhuList = async () => (await getCollection('khu-vuc')).sort((a, b) => a.data.order - b.data.order);
export const getKhu = (slug: KhuSlug) => getEntry('khu-vuc', slug);
export const getDuAnList = async () =>
  (await getCollection('du-an'))
    .filter((p) => !isExcludedSlug(p.data.slug))
    .sort((a, b) => (b.data.updated?.getTime() ?? 0) - (a.data.updated?.getTime() ?? 0));
/** Dự án đã thẩm định (có điểm ba cửa và giá): dùng cho công cụ chấm điểm, so sánh, trợ lý. */
export type DuAnDanhGia = DuAn & { data: DuAn['data'] & { gates: NonNullable<DuAn['data']['gates']>; priceFrom: number } };
export const daThamDinh = (p: DuAn): p is DuAnDanhGia => !!p.data.gates && p.data.priceFrom != null;
export const getDuAnDanhGia = async () => (await getDuAnList()).filter(daThamDinh);
/** Giá dùng để sắp xếp: dự án chưa có giá xuống cuối */
export const giaSapXep = (p: DuAn) => p.data.sampleUnitPrice ?? p.data.priceFrom ?? 99999;
export const getHaTangList = async () => (await getCollection('ha-tang')).sort((a, b) => a.data.order - b.data.order);
export const getChuyenDeList = async () => (await getCollection('chuyen-de')).sort((a, b) => a.data.order - b.data.order);
export const getChuyenDeMap = async () => new Map((await getCollection('chuyen-de')).map((c) => [c.id, c.data]));
/** Số phút đọc = số chữ trong bài / 200 (không nhập tay). Bỏ qua thẻ HTML, hình SVG, dấu Markdown. */
const phutDoc = (body = '') => {
  const chu = body.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\{#[\w-]+\}|\]\([^)]*\)|[#*|>_[\]-]/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(chu / 200));
};
const coPhutDoc = <T extends { body?: string; data: { readingTime: number } }>(a: T): T => ({ ...a, data: { ...a.data, readingTime: phutDoc(a.body) } });
export const getGocNhinList = async () => (await getCollection('goc-nhin')).map(coPhutDoc).sort(byDateDesc);
export const getBaiPhanTichList = async () => (await getCollection('bai-phan-tich')).map(coPhutDoc).sort(byDateDesc);

/** Giải danh sách tham chiếu {collection,id}[] thành bản ghi, bỏ bản ghi không còn tồn tại. */
export async function resolveMany<C extends 'du-an' | 'ha-tang' | 'khu-vuc' | 'goc-nhin' | 'bai-phan-tich'>(refs: { collection: C; id: string }[] | undefined) {
  if (!refs?.length) return [] as CollectionEntry<C>[];
  const out = await Promise.all(refs.map((r) => getEntry(r.collection, r.id) as Promise<CollectionEntry<C> | undefined>));
  return out.filter(Boolean) as CollectionEntry<C>[];
}

/** Giá thuê thật trong hồ sơ (triệu/tháng). `giua` là mức giữa khoảng, dùng để tính dòng tiền. Chưa có thì null. */
export function giaThueThat(p: DuAn) {
  const { rentFrom, rentTo, rentSource, rentDate } = p.data;
  const tu = rentFrom ?? rentTo, den = rentTo ?? rentFrom;
  return tu == null || den == null ? null : { tu, den, giua: (tu + den) / 2, nguon: rentSource, ngay: rentDate };
}
/** Nhãn cho mọi dòng tiền chưa có giá thuê thật */
export const UOC_TINH_CHUNG = `Ước tính chung ${settings.cashflow.tySuatThue.toLocaleString('vi-VN')}%/năm`;

/**
 * Dòng tiền căn mẫu của dự án ở 1 mức vay (trang dự án, bài phân tích, quiz trang chủ).
 * Dùng bộ tính 3.0 với đúng giả định của công cụ Tính dòng tiền đầy đủ (lãi nhanh cố định, trả đều).
 * Có giá thuê thật (rentFrom, rentTo) thì dùng mức giữa. Chưa có thì ước tính theo tỷ suất chung settings.cashflow.tySuatThue, `uocTinh` = true để giao diện ghi rõ.
 * Đơn vị: tiền tháng TRIỆU, tienMat TRIỆU (vốn tự có, chưa gồm phí).
 */
export function projectCashflow(p: DuAn, ltv: number) {
  const gia = p.data.sampleUnitPrice ?? p.data.priceFrom ?? 0;
  const c = settings.cashflow;
  const that = giaThueThat(p);
  const uocTinh = !that;
  const thue = that?.giua ?? thueUocTinh(gia, c.tySuatThue);
  const r = quickCashflow(c, gia, ltv, c.laiNhanh, c.soNam, thue);
  return { gia, thue, uocTinh, dongTien: r.dongTien, tra: r.tra, thueRong: r.thueRong, tienMat: gia * 1000 * (1 - ltv / 100), namDuong: r.namDuong };
}

/** Lộ trình đọc 5 bước dựa trên một dự án: Hồ sơ → So sánh → Hub → Bài toán tiền → Nhận định. */
export async function readingPathFor(p: DuAn) {
  const bpt = await getBaiPhanTichList();
  const gn = await getGocNhinList();
  const khu = await getEntry('khu-vuc', p.data.khu.id);
  const cmp =
    (p.data.compareArticle && bpt.find((b) => b.id === p.data.compareArticle!.id)) ||
    bpt.find((b) => b.data.duAn.id === p.id && b.data.kind === 'so-sanh') ||
    bpt.find((b) => b.data.duAn.id === p.id);
  const view =
    gn.find((g) => g.data.relatedProjects.some((r) => r.id === p.id)) ||
    gn.find((g) => g.data.khu.some((k) => k.id === p.data.khu.id)) ||
    gn[0];
  const steps = [
    { kind: 'Hồ sơ dự án', title: `Hồ sơ ${p.data.name}: bảng giá và dòng tiền`, href: routes.duAn(p.data.slug) },
    cmp
      ? { kind: 'So sánh', title: cmp.data.title, href: routes.baiPhanTich(cmp.data.slug), minutes: cmp.data.readingTime }
      : { kind: 'So sánh', title: 'Phân tích thực tế', href: routes.baiPhanTichList() },
    { kind: 'Hub khu vực', title: khu ? `Hub ${khu.data.name}: hạ tầng và giá theo quý` : 'Hub khu vực', href: routes.hub(p.data.khu.id as KhuSlug) },
    (() => {
      const gia = p.data.sampleUnitPrice ?? p.data.priceFrom;
      return { kind: 'Bài toán tiền', title: gia != null ? `Tính dòng tiền căn ${gia.toLocaleString('vi-VN')} tỷ` : 'Tính dòng tiền khi vay mua căn này', href: routes.tinhDongTien() };
    })(),
    view
      ? { kind: 'Nhận định', title: view.data.title, href: routes.baiViet(view.data.slug), minutes: view.data.readingTime }
      : { kind: 'Nhận định', title: 'Góc nhìn Mr.Thông tin', href: routes.gocNhin() },
  ];
  return steps;
}

/** Trả góp mỗi tháng cho bảng giá dự án: vay 70%, trả đều, lãi và kỳ hạn lấy từ giả định chung (settings.cashflow). */
export function unitRow(u: { type: string; area: number; pricePerM2: number }) {
  const tong = (u.area * u.pricePerM2) / 1000; // tỷ
  const vay = tong * 1000 * 0.7;
  const r = settings.cashflow.laiNhanh / 100 / 12;
  const n = settings.cashflow.soNam * 12;
  const thang = (vay * r) / (1 - Math.pow(1 + r, -n));
  return { ...u, tong, traTruoc: tong * 0.3, thang };
}
