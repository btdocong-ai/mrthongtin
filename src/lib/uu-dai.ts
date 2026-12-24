/**
 * Dự án đã bán hết hoặc chỉ còn giao dịch chuyển nhượng thì không còn chính sách của chủ đầu tư:
 * ẩn hỗ trợ lãi suất 0%, chiết khấu và câu "thay đổi theo từng đợt mở bán" (anh chốt 24/12/2026).
 */
interface DuAnToiThieu { data: { status: string }; body?: string }

/** Chủ đầu tư còn bán thêm (dòng "Loại giá" ghi Sơ cấp, Quỹ CĐT, phân khu mới) thì vẫn giữ chính sách */
export function laChuyenNhuong(p: DuAnToiThieu): boolean {
  if (p.data.status === 'het') return true;
  const loaiGia = p.body?.match(/\*\*Loại giá\*\*\s*\|\s*(.+?)\s*\|/)?.[1] ?? '';
  return /chuyển nhượng|thứ cấp/i.test(loaiGia) && !/sơ cấp|quỹ cđt|quỹ cuối|phân khu mới/i.test(loaiGia);
}

const UU_DAI = /HTLS|hỗ trợ lãi suất|(?:LS|lãi suất) 0%|chiết khấu|\bCK\b/i;

/** Bỏ vế nói về ưu đãi trong từng dòng, giữ vế còn lại. Cả dòng chỉ nói ưu đãi thì bỏ dòng. */
export function boUuDai(dong: string[]): string[] {
  return dong
    .map((t) => {
      if (!UU_DAI.test(t)) return t;
      const con = t.split(/[;,]\s/).filter((x) => !UU_DAI.test(x)).join(', ').trim();
      // Cắt ngang dấu ngoặc thì câu còn lại không trọn nghĩa
      return con.split('(').length === con.split(')').length ? con : '';
    })
    .filter(Boolean);
}
