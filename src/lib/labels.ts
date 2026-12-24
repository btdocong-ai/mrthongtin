/** Danh mục cố định và nhãn tiếng Việt dùng chung (schema, CMS, giao diện). */
export const KHU = ['khu-dong', 'khu-tay', 'khu-nam', 'khu-bac', 'mien-bac', 'mien-trung', 'mien-nam'] as const;
/** Hub vùng miền (ngoài Hà Nội): chưa có bản đồ hạ tầng riêng */
export const isMien = (slug: string) => slug.startsWith('mien-');
export const KET_LUAN = ['nen-mua-o', 'mua-giu-tien', 'cho-nhip-dieu-chinh'] as const;
export const MUC_DICH = ['de-o', 'cho-thue', 'giu-tien'] as const;
export const TAM_TIEN = ['duoi-4', '4-8', 'tren-8'] as const;

export type KetLuan = (typeof KET_LUAN)[number];
export type MucDich = (typeof MUC_DICH)[number];
export type TamTien = (typeof TAM_TIEN)[number];

export const KET_LUAN_LABEL: Record<KetLuan, string> = {
  'nen-mua-o': 'Nên mua ở',
  'mua-giu-tien': 'Mua giữ tiền',
  'cho-nhip-dieu-chinh': 'Chờ nhịp điều chỉnh',
};

export const MUC_DICH_LABEL: Record<MucDich, string> = {
  'de-o': 'Mua để ở',
  'cho-thue': 'Cho thuê lấy dòng tiền',
  'giu-tien': 'Giữ tiền chờ tăng giá',
};

export const TAM_TIEN_LABEL: Record<TamTien, string> = {
  'duoi-4': 'Dưới 4 tỷ',
  '4-8': '4–8 tỷ',
  'tren-8': 'Trên 8 tỷ',
};

export const KIND_LABEL = {
  'bai-tru-cot': 'Bài trụ cột',
  'case-study': 'Case study',
  'phan-tich': 'Phân tích',
  'phuong-phap': 'Phương pháp',
  'so-sanh': 'So sánh',
  'diem-tru': 'Điểm trừ',
  'bang-gia': 'Bảng giá',
} as const;

export const LOAI_HINH = ['Chung cư', 'Thấp tầng', 'Liền kề', 'Biệt thự', 'Shophouse'] as const;
export const TINH_TRANG = ['mo', 'sap', 'het', 'dang-giao', 'giao'] as const;
export const STATUS_LABEL = { mo: 'Đang mở bán', sap: 'Sắp mở bán', het: 'Đã bán hết', 'dang-giao': 'Đang bàn giao', giao: 'Đã bàn giao' } as const;
export const HA_TANG_STATUS = {
  'da-xong': { label: 'Đã xong', cls: 'done', dot: '✓' },
  'dang-lam': { label: 'Đang làm', cls: 'doing', dot: '…' },
  'chuan-bi': { label: 'Chuẩn bị', cls: 'plan', dot: '○' },
} as const;

/** Tầm tiền theo giá căn (tỷ) */
export const tamTienOf = (ty: number): TamTien => (ty < 4 ? 'duoi-4' : ty <= 8 ? '4-8' : 'tren-8');
/** Như tamTienOf nhưng chấp nhận giá trống (đang cập nhật) */
export const tamTienOrEmpty = (ty?: number) => (ty == null ? '' : tamTienOf(ty));
