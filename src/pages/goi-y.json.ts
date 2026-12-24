/**
 * Kho dự án chưa chấm cho bộ 3 câu hỏi trang chủ, chỉ tải khi khách trả lời câu đầu tiên.
 * Mỗi dự án 1 mảng gọn: [slug, tên, khu, quận/huyện, tình trạng, tầm giá, giá từ (tỷ), ảnh]. Đã xếp sẵn thứ tự gợi ý.
 * Bỏ dự án đã bán hết và dự án chưa có giá (không biết thuộc tầm nào).
 */
import type { APIRoute } from 'astro';
import { getDuAnList, daThamDinh } from '@/lib/data';
import { STATUS_LABEL, tamTienOf } from '@/lib/labels';

const THU_TU = ['mo', 'dang-giao', 'giao', 'sap'];

export const GET: APIRoute = async () => {
  const ds = (await getDuAnList())
    .filter((p) => !daThamDinh(p) && p.data.status !== 'het' && p.data.priceFrom != null)
    // Đang mở bán trước, rồi dự án mới cập nhật, rồi giá thấp
    .sort((a, b) =>
      THU_TU.indexOf(a.data.status) - THU_TU.indexOf(b.data.status) ||
      (b.data.updated?.getTime() ?? 0) - (a.data.updated?.getTime() ?? 0) ||
      a.data.priceFrom! - b.data.priceFrom!)
    .map(({ data: d }) => [
      d.slug, d.name, d.khu.id, d.district, STATUS_LABEL[d.status].toLowerCase(), tamTienOf(d.priceFrom!), d.priceFrom,
      (d.gallery.find((g) => g.image)?.image ?? '').replace('https://img.mrthongtin.com/', ''),
    ]);
  return new Response(JSON.stringify(ds), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
