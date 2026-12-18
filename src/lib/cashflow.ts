/**
 * Công thức tính dòng tiền khi vay mua nhà để cho thuê. Dùng chung cho máy chủ (render sẵn) và trình duyệt.
 * Đơn vị: giá căn tính bằng TỶ, tiền tháng tính bằng TRIỆU.
 */
export type CachTra = 'goc-deu' | 'nien-kim';

export interface CFInput {
  gia: number;            // tỷ
  tyLeVay: number;        // %
  laiUuDai: number;       // %/năm
  thangUuDai: number;     // tháng
  laiThaNoi: number;      // %/năm sau ưu đãi
  soNam: number;          // năm
  cachTra: CachTra;
  tienThue: number;       // triệu/tháng
  soc: number;            // điểm % cộng thêm vào lãi sau ưu đãi
  thangTrong: number;     // tháng trống mỗi năm
  chiPhiVanHanh: number;  // % tiền thuê
  tangGiaThue: number;    // %/năm
  phiMua: number;         // % giá
  tinhThue: boolean;      // thuế cho thuê 10% khi doanh thu năm > 100 triệu
}

export interface YearRow {
  year: number;
  duNo: number;       // triệu, cuối năm
  goc: number;        // triệu
  lai: number;        // triệu
  thueRong: number;   // triệu
  dongTien: number;   // triệu
  luyKe: number;      // triệu
}

export interface CFResult {
  vay: number;                 // triệu
  tienMat: number;             // triệu (vốn tự có + phí)
  thang1: { tra: number; goc: number; lai: number; thueRong: number; dongTien: number };
  thangSauUuDai: { tra: number; tang: number };
  years: YearRow[];
  namDuong: number | null;     // năm đầu tiên dòng tiền năm dương
  tongLai: number;             // triệu
  tySuat: number;              // % tiền thuê năm / giá
}

/** Tiền thuê ròng mỗi tháng (đã trừ tháng trống, chi phí vận hành, thuế) ở năm thứ y (bắt đầu 0). */
export function thueRongThang(i: Pick<CFInput, 'tienThue' | 'thangTrong' | 'chiPhiVanHanh' | 'tangGiaThue' | 'tinhThue'>, y = 0) {
  const gross = i.tienThue * Math.pow(1 + i.tangGiaThue / 100, y);
  const thangThu = Math.max(0, 12 - i.thangTrong);
  const doanhThuNam = gross * thangThu;
  const thue = i.tinhThue && doanhThuNam > 100 ? 0.1 * doanhThuNam : 0;
  return (doanhThuNam * (1 - i.chiPhiVanHanh / 100) - thue) / 12;
}

const annuity = (P: number, rMonth: number, n: number) => (rMonth === 0 ? P / n : (P * rMonth) / (1 - Math.pow(1 + rMonth, -n)));

export function simulate(i: CFInput): CFResult {
  const vay = i.gia * 1000 * (i.tyLeVay / 100);
  const n = Math.round(i.soNam * 12);
  const gocDeu = vay / n;
  let duNo = vay;
  let tongLai = 0;
  let payNK = 0;
  let curRate = -1;
  const months: { tra: number; goc: number; lai: number }[] = [];
  for (let m = 0; m < n; m++) {
    const rate = (m < i.thangUuDai ? i.laiUuDai : i.laiThaNoi + i.soc) / 100 / 12;
    const lai = duNo * rate;
    let goc: number;
    if (i.cachTra === 'goc-deu') goc = gocDeu;
    else {
      if (rate !== curRate) { payNK = annuity(duNo, rate, n - m); curRate = rate; }
      goc = payNK - lai;
    }
    goc = Math.min(goc, duNo);
    duNo -= goc;
    tongLai += lai;
    months.push({ tra: goc + lai, goc, lai });
  }
  const years: YearRow[] = [];
  let luyKe = 0;
  let namDuong: number | null = null;
  let remain = vay;
  for (let y = 0; y < Math.ceil(n / 12); y++) {
    const slice = months.slice(y * 12, y * 12 + 12);
    const goc = slice.reduce((s, x) => s + x.goc, 0);
    const lai = slice.reduce((s, x) => s + x.lai, 0);
    remain -= goc;
    const thueRong = thueRongThang(i, y) * slice.length;
    const dongTien = thueRong - goc - lai;
    luyKe += dongTien;
    if (namDuong === null && dongTien >= 0) namDuong = y + 1;
    years.push({ year: y + 1, duNo: Math.max(0, remain), goc, lai, thueRong, dongTien, luyKe });
  }
  const t1 = months[0] ?? { tra: 0, goc: 0, lai: 0 };
  const thue1 = thueRongThang(i, 0);
  const after = months[Math.min(i.thangUuDai, n - 1)] ?? t1;
  return {
    vay,
    tienMat: i.gia * 1000 * (1 - i.tyLeVay / 100) + i.gia * 1000 * (i.phiMua / 100),
    thang1: { tra: t1.tra, goc: t1.goc, lai: t1.lai, thueRong: thue1, dongTien: thue1 - t1.tra },
    thangSauUuDai: { tra: after.tra, tang: after.tra - t1.tra },
    years,
    namDuong,
    tongLai,
    tySuat: i.gia > 0 ? ((i.tienThue * 12) / (i.gia * 1000)) * 100 : 0,
  };
}

/** Ô tính nhanh (trang chủ, khối dòng tiền âm): lãi cố định, trả đều hằng tháng. */
export function quick(gia: number, tyLeVay: number, lai: number, soNam: number, tienThue: number, base: Pick<CFInput, 'thangTrong' | 'chiPhiVanHanh' | 'tangGiaThue' | 'tinhThue'>) {
  return simulate({ gia, tyLeVay, laiUuDai: lai, thangUuDai: 0, laiThaNoi: lai, soNam, cachTra: 'nien-kim', tienThue, soc: 0, phiMua: 0, ...base });
}

/** 3 cách đưa dòng tiền âm về 0 (Đề xuất 1). */
export function fixOptions(i: CFInput) {
  const base = simulate(i);
  const now = base.thang1.dongTien;
  const ltv50 = Math.min(i.tyLeVay, 50);
  const o1 = simulate({ ...i, tyLeVay: ltv50 });
  const o2 = simulate({ ...i, soNam: 35 });
  // tiền thuê cần để dòng tiền tháng đầu về 0, làm tròn lên triệu
  let rent = i.tienThue;
  while (simulate({ ...i, tienThue: rent }).thang1.dongTien < 0 && rent < i.tienThue + 200) rent += 1;
  const o3 = simulate({ ...i, tienThue: rent });
  const comboRent = Math.round(i.tienThue * 1.15);
  const combo = simulate({ ...i, tyLeVay: ltv50, tienThue: comboRent });
  return {
    now,
    base,
    giamVay: { ltv: ltv50, after: o1.thang1.dongTien, tienMatTruoc: base.tienMat, tienMatSau: o1.tienMat, traTruoc: base.thang1.tra, traSau: o1.thang1.tra, them: o1.tienMat - base.tienMat },
    keoDai: { after: o2.thang1.dongTien, traSau: o2.thang1.tra, laiTruoc: base.tongLai, laiSau: o2.tongLai },
    tangThue: { rent, after: o3.thang1.dongTien, ysTruoc: base.tySuat, ysSau: o3.tySuat },
    ketHop: { ltv: ltv50, rent: comboRent, dongTien: combo.thang1.dongTien, tienMat: combo.tienMat, namDuong: combo.namDuong },
  };
}

/* ===== Định dạng số kiểu Việt Nam ===== */
const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: d });
/** triệu → "27,3 tr" */
export const fmtTr = (x: number, sign = false) => `${sign ? (x >= 0 ? '+' : '−') : x < 0 ? '−' : ''}${vn(Math.abs(x))} tr`;
/** triệu → "3,12 tỷ" */
export const fmtTyFromTr = (x: number, sign = false) => `${sign ? (x >= 0 ? '+' : '−') : x < 0 ? '−' : ''}${vn(Math.abs(x) / 1000, 2)} tỷ`;
/** tỷ → "5,2 tỷ" */
export const fmtTy = (x: number) => `${vn(x, 2)} tỷ`;
export const fmtNum = vn;
/** Số tiền lớn: dưới 1 tỷ hiện triệu, trên hiện tỷ */
export const fmtMoney = (tr: number, sign = false) => (Math.abs(tr) >= 1000 ? fmtTyFromTr(tr, sign) : fmtTr(tr, sign));
