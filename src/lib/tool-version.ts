/**
 * Đánh số phiên bản công cụ (anh chốt 21/12/2026):
 * - Bản đầu tiên là 1.0.1.
 * - Mỗi tính năng bổ sung +1 ở số giữa, mỗi lỗi sửa +1 ở số cuối. Ví dụ 3 tính năng + 4 lỗi → 1.3.4.
 * - Số giữa chạy 0…10; tính năng thứ 11 cộng dồn sang số đầu và về x.0.1 (1.10.y → 2.0.1).
 * - Số cuối đếm lỗi đã sửa trong số đầu hiện tại; chưa sửa lỗi nào thì là 1.
 * Nhật ký từng công cụ ở src/data/phien-ban-cong-cu.json (khoá = đường dẫn trang).
 */
import data from '@/data/phien-ban-cong-cu.json';

export interface VersionEntry { date: string; features?: number; fixes?: number; base?: string; note?: string }

export function computeVersion(log: VersionEntry[] = []): string {
  let major = 1, minor = 0, fixes = 0;
  let literal: string | null = null; // mốc anh chốt tay, giữ nguyên văn tới lần nâng cấp sau
  for (const e of log) {
    if (e.base) {
      const [a, b, c] = e.base.split('.').map(Number);
      major = a || 1; minor = b || 0; fixes = c && c > 1 ? c : 0;
      literal = e.base;
    }
    for (let i = 0; i < (e.features ?? 0); i++) {
      if (minor >= 10) { major += 1; minor = 0; fixes = 0; } else minor += 1;
    }
    fixes += e.fixes ?? 0;
    if ((e.features ?? 0) + (e.fixes ?? 0) > 0) literal = null;
  }
  if (literal) return literal;
  return `${major}.${minor}.${Math.max(1, fixes)}`;
}

const LOG = data.tools as Record<string, VersionEntry[]>;
const norm = (p: string) => (p.endsWith('/') ? p : p + '/');

export function toolVersion(path: string): string {
  return computeVersion(LOG[norm(path)]);
}
