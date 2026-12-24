import type { APIRoute } from 'astro';
import { routes, type KhuSlug } from '@/lib/routes';
import { getKhuList, getDuAnList, getGocNhinList, getBaiPhanTichList, getHaTangList } from '@/lib/data';
import { kiemTraSoLieu } from '@/lib/kiem-tra';

/** Chỉ mục cho ô Tìm nhanh (Ctrl K): trang, Hub, dự án, bài, hạ tầng. */
export const GET: APIRoute = async () => {
  await kiemTraSoLieu(); // căn mẫu, tầm tiền, trạng thái hạ tầng: sai thì dừng build
  const [khu, duAn, gn, bpt, ht] = await Promise.all([getKhuList(), getDuAnList(), getGocNhinList(), getBaiPhanTichList(), getHaTangList()]);
  const items = [
    { g: 'Trang', t: 'Trang chủ', d: 'Bắt đầu từ con số của anh chị', u: routes.home() },
    { g: 'Trang', t: 'Về chúng tôi', d: 'Minh Thông, người sáng lập mrthongtin.com', u: routes.veChungToi() },
    { g: 'Trang', t: 'Góc nhìn Mr.Thông tin', d: 'Quy hoạch, dòng tiền, thực địa, kinh nghiệm', u: routes.gocNhin() },
    { g: 'Trang', t: 'Tra cứu dự án', d: 'Lọc theo khu, tầm tiền, loại hình', u: routes.traCuu() },
    { g: 'Trang', t: 'Phân tích thực tế', d: 'Điểm trừ, so sánh, bảng giá từng dự án', u: routes.baiPhanTichList() },
    { g: 'Trang', t: 'Kho công cụ', u: routes.khoCongCu() },
    { g: 'Trang', t: 'Tính dòng tiền', d: 'Trả góp, cho thuê, sốc lãi suất', u: routes.tinhDongTien() },
    { g: 'Trang', t: 'Bảng kiểm hợp đồng mua bán', d: '7 chủ đề tự đối chiếu trước khi ký', u: '/kho-cong-cu/doc-nhanh-hop-dong/' },
    ...khu.map((k) => ({ g: 'Hub khu vực', t: `Hub ${k.data.name}`, d: k.data.districts, u: routes.hub(k.data.slug as KhuSlug) })),
    ...duAn.map((p) => ({ g: 'Dự án', t: p.data.name, d: `${p.data.district}, ${p.data.province} · ${p.data.developer}`, u: routes.duAn(p.data.slug) })),
    ...gn.map((a) => ({ g: 'Góc nhìn', t: a.data.title, d: a.data.lede.slice(0, 90), u: routes.baiViet(a.data.slug) })),
    ...bpt.map((a) => ({ g: 'Phân tích thực tế', t: a.data.title, d: a.data.lede.slice(0, 90), u: routes.baiPhanTich(a.data.slug) })),
    ...ht.map((h) => ({ g: 'Hạ tầng', t: h.data.name, d: h.data.desc, u: routes.hub(h.data.khu.id as KhuSlug, h.data.slug) })),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
