/**
 * Kiểm tra số liệu tự động, chạy mỗi lần build (gọi từ pages/search.json.ts).
 * LỖI: dừng build, web giữ nguyên bản đang chạy cho tới khi sửa số. NHẮC: chỉ in ra, vẫn build.
 */
import { getCollection } from 'astro:content';
import settings from '@/data/settings.json';
import mapDong from '@/data/maps/khu-dong.json';
import mapTay from '@/data/maps/khu-tay.json';
import mapNam from '@/data/maps/khu-nam.json';
import mapBac from '@/data/maps/khu-bac.json';
import { giaThueThat } from './data';
import { cacLoaiCan, canTheoTam, giaTheoLoai } from './gia';
import { defaultInputFromSettings, simulateCashflow } from './cashflow-v3';
import { TAM_TIEN, tamTienOf } from './labels';

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d });
const khop = (a: string, b: string) => a.toLowerCase().replace(/\+|\s/g, '') === b.toLowerCase().replace(/\+|\s/g, '');

export async function kiemTraSoLieu() {
  const loi: string[] = [];
  const nhac: string[] = [];
  const duAn = await getCollection('du-an');

  for (const p of duAn) {
    const d = p.data;
    const canHo = giaTheoLoai(p).canHo;
    const dong = cacLoaiCan(p);
    for (const u of d.units) {
      // Căn mẫu phải nằm trong khoảng giá của chính dự án
      if (!canHo) loi.push(`${d.name}: có căn mẫu ${u.type} nhưng chưa có đơn giá căn hộ.`);
      else if (u.pricePerM2 < canHo.tu || u.pricePerM2 > canHo.den) loi.push(`${d.name}: căn mẫu ${u.type} giá ${vn(u.pricePerM2)} tr/m² nằm ngoài khoảng ${vn(canHo.tu)}–${vn(canHo.den)} tr/m².`);
      const tong = (u.area * u.pricePerM2) / 1000;
      const k = dong.find((x) => khop(x.label, u.type));
      if (k && (tong < k.tong.tu * 0.99 || tong > k.tong.den * 1.01)) loi.push(`${d.name}: căn mẫu ${u.type} tổng ${vn(tong, 2)} tỷ nằm ngoài khoảng ${vn(k.tong.tu)}–${vn(k.tong.den)} tỷ.`);
    }
    const u2 = d.units.find((u) => /2pn/i.test(u.type));
    if (u2 && d.sampleUnitPrice != null && Math.abs((u2.area * u2.pricePerM2) / 1000 - d.sampleUnitPrice) > 0.1) loi.push(`${d.name}: giá căn mẫu ${vn(d.sampleUnitPrice, 2)} tỷ khác căn 2PN trong bảng (${vn((u2.area * u2.pricePerM2) / 1000, 2)} tỷ).`);
    // Dự án gợi ý phải đúng tầm tiền
    for (const t of TAM_TIEN) {
      const c = canTheoTam(p, t);
      if (c && tamTienOf(c.gia) !== t) loi.push(`${d.name}: căn gợi ý ${vn(c.gia)} tỷ không thuộc tầm "${t}".`);
    }
    const thue = giaThueThat(p);
    if (thue) {
      if (thue.tu > thue.den) loi.push(`${d.name}: giá thuê từ ${vn(thue.tu)} tr lớn hơn đến ${vn(thue.den)} tr.`);
      if (!d.rentSource || !d.rentDate) nhac.push(`${d.name}: có giá thuê nhưng thiếu nguồn hoặc ngày.`);
      const ty = d.sampleUnitPrice ? (thue.giua * 12) / (d.sampleUnitPrice * 10) : 0;
      if (ty > 5) nhac.push(`${d.name}: giá thuê ${vn(thue.giua)} tr tương đương ${vn(ty)}%/năm, cao bất thường.`);
    }
  }

  for (const k of await getCollection('khu-vuc'))
    for (const t of k.data.capitalTiers)
      for (const r of t.projects) {
        const p = duAn.find((x) => x.id === r.id);
        if (p && cacLoaiCan(p).length && !canTheoTam(p, t.tamTien)) loi.push(`Hub ${k.data.name}: ${p.data.name} không có căn nào ở tầm "${t.tamTien}".`);
      }

  // Hạ tầng: trạng thái và dòng tiến độ không được mâu thuẫn
  for (const m of [mapDong, mapTay, mapNam, mapBac])
    for (const h of m.infrastructure)
      if (['dang-thi-cong', 'moi-khoi-cong', 'da-van-hanh'].includes(h.status) && /quy hoạch|chuẩn bị đầu tư/i.test(h.timeline)) loi.push(`Bản đồ ${m.regionName}: ${h.name} ghi "${h.statusLabel}" nhưng tiến độ lại là "${h.timeline}".`);

  // Số viết tay trong 2 bài phải khớp bộ giả định chung
  const base = defaultInputFromSettings(settings.cashflow);
  const rec = simulateCashflow(base).monthlyRecords;
  const bai = await getCollection('goc-nhin');
  for (const [id, so] of [
    ['het-uu-dai-lai-suat', [rec[0].totalDebtService, rec[24].totalDebtService]],
    ['chu-ky-bds-2026-2028', [rec[24].totalDebtService, -rec[24].operatingCashflow]],
  ] as [string, number[]][]) {
    const body = bai.find((b) => b.id === id)?.body;
    for (const x of body ? so : []) if (!body!.includes(vn(x / 1e6))) nhac.push(`Bài "${id}": thiếu số ${vn(x / 1e6)} triệu theo giả định hiện tại, cần cập nhật lại số trong bài.`);
  }

  nhac.forEach((x) => console.warn(`[số liệu] NHẮC: ${x}`));
  if (loi.length) throw new Error(`Số liệu chưa khớp, dừng build:\n- ${loi.join('\n- ')}`);
}
