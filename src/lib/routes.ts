/**
 * Mọi đường dẫn nội bộ của web đều tạo từ file này. Nút và thẻ chỉ gọi hàm ở đây,
 * không viết tay chuỗi "/..." trong component để tránh link chết.
 */

export type KhuSlug = 'khu-dong' | 'khu-tay' | 'khu-nam' | 'khu-bac' | 'mien-bac' | 'mien-trung' | 'mien-nam';

export interface HubInfo {
  slug: KhuSlug;
  name: string;
  districts: string;
}

/** 4 Hub khu vực Hà Nội (chốt 18/12/2026) + 3 Hub vùng miền (19/12/2026). */
export const HUBS: HubInfo[] = [
  { slug: 'khu-dong', name: 'Khu Đông', districts: 'Gia Lâm, Long Biên, Văn Giang' },
  { slug: 'khu-tay', name: 'Khu Tây', districts: 'Nam Từ Liêm, Hà Đông, Hoài Đức' },
  { slug: 'khu-nam', name: 'Khu Nam', districts: 'Hoàng Mai, Thanh Trì, Thường Tín' },
  { slug: 'khu-bac', name: 'Khu Bắc', districts: 'Đông Anh, Mê Linh, Sóc Sơn' },
  { slug: 'mien-bac', name: 'Miền Bắc', districts: 'Quảng Ninh, Hải Phòng, Bắc Ninh, Ninh Bình, Phú Thọ' },
  { slug: 'mien-trung', name: 'Miền Trung', districts: 'Thanh Hóa, Nghệ An, Đà Nẵng, Khánh Hòa' },
  { slug: 'mien-nam', name: 'Miền Nam', districts: 'TP.HCM, Đồng Nai, Tây Ninh, An Giang' },
];

export type MucDich = 'de-o' | 'cho-thue' | 'giu-tien';

export const routes = {
  home: () => '/',
  gocNhin: (q?: { mucDich?: MucDich; chuyenDe?: string }) => {
    const p = new URLSearchParams();
    if (q?.mucDich) p.set('muc-dich', q.mucDich);
    if (q?.chuyenDe) p.set('chuyen-de', q.chuyenDe);
    const s = p.toString();
    return '/goc-nhin/' + (s ? `?${s}` : '');
  },
  chuyenDe: (slug: string) => `/goc-nhin/chuyen-de/${slug}/`,
  baiViet: (slug: string, anchor?: string) => `/goc-nhin/${slug}/` + (anchor ? `#${anchor}` : ''),
  hub: (khu: KhuSlug, moc?: string) => `/hub/${khu}/` + (moc ? `#${moc}` : ''),
  traCuu: (q?: { khu?: KhuSlug; tamTien?: string; mucDich?: MucDich; tinh?: string; chuDauTu?: string; loai?: string; huong?: string; tang?: string }) => {
    const p = new URLSearchParams();
    if (q?.khu) p.set('khu', q.khu);
    if (q?.tinh) p.set('tinh', q.tinh);
    if (q?.chuDauTu) p.set('chu-dau-tu', q.chuDauTu);
    if (q?.loai) p.set('loai', q.loai);
    if (q?.tamTien) p.set('tam-tien', q.tamTien);
    if (q?.mucDich) p.set('muc-dich', q.mucDich);
    if (q?.huong) p.set('huong', q.huong); // mã hướng N,NE,E,SE,S,SW,W,NW (từ công cụ Hướng nhà theo tuổi)
    if (q?.tang) p.set('tang', q.tang); // tầng gợi ý, ví dụ 18,12,9 (từ công cụ Chọn tầng)
    const s = p.toString();
    return '/tra-cuu-du-an/' + (s ? `?${s}` : '');
  },
  duAn: (slug: string, section?: string) => `/tra-cuu-du-an/${slug}/` + (section ? `#${section}` : ''),
  baiPhanTichList: () => '/tra-cuu-du-an/bai-phan-tich/',
  baiPhanTich: (slug: string, anchor?: string) =>
    `/tra-cuu-du-an/bai-phan-tich/${slug}/` + (anchor ? `#${anchor}` : ''),
  khoCongCu: () => '/kho-cong-cu/',
  /** Cụm Phong thủy và xây dựng */
  huongNha: (q?: { nam?: number; gioi?: 'nam' | 'nu' }) => '/kho-cong-cu/huong-nha-theo-tuoi/' + (q?.nam ? `?nam=${q.nam}&gioi=${q.gioi ?? 'nam'}` : ''),
  thuocLoBan: (mm?: number) => '/kho-cong-cu/thuoc-lo-ban/' + (mm ? `?mm=${mm}` : ''),
  tuoiMuaNha: () => '/kho-cong-cu/nam-dep-lam-nha/',
  duToanSuaNha: () => '/kho-cong-cu/du-toan-sua-nha/',
  chonTang: () => '/kho-cong-cu/chon-tang-so-can/',
  ngayDep: () => '/kho-cong-cu/xem-ngay-dep/',
  bepBanTho: () => '/kho-cong-cu/bo-tri-bep-ban-tho/',
  phoiMau: (tab?: 'cau-thang') => '/kho-cong-cu/phoi-mau-noi-that/' + (tab ? '?tab=cau-thang' : ''),
  /** Tài chính bổ sung */
  khaNangVay: () => '/kho-cong-cu/kha-nang-vay-theo-thu-nhap/',
  chiPhiMuaNha: () => '/kho-cong-cu/chi-phi-mua-nha-ngoai-gia-ban/',
  /** Mở công cụ đầy đủ, có thể mang theo số (giá TỶ, thuê TRIỆU, lãi cố định → thangUuDai=0) */
  tinhDongTien: (q?: { cachTra?: 'nien-kim' | 'goc-deu'; gia?: number; tyLeVay?: number; tienThue?: number; lai?: number; soNam?: number; kichBan?: string; loaiHinh?: string; noiThatTr?: number; thangHoanThien?: number }) => {
    const p = new URLSearchParams();
    if (q?.kichBan) p.set('kb', q.kichBan);
    if (q?.loaiHinh) p.set('lh', q.loaiHinh);
    if (q?.gia != null) p.set('gia', String(q.gia));
    if (q?.tyLeVay != null) p.set('tyLeVay', String(q.tyLeVay));
    if (q?.tienThue != null) p.set('tienThue', String(q.tienThue));
    if (q?.cachTra) p.set('cachTra', q.cachTra);
    if (q?.lai != null) { p.set('laiUuDai', String(q.lai)); p.set('laiThaNoi', String(q.lai)); p.set('thangUuDai', '0'); }
    if (q?.soNam != null) p.set('soNam', String(q.soNam));
    if (q?.noiThatTr != null) p.set('capexFurniture', String(q.noiThatTr)); // triệu đồng
    if (q?.thangHoanThien != null) p.set('fitoutAndLeaseUpMonths', String(q.thangHoanThien));
    const s = p.toString();
    return '/kho-cong-cu/tinh-dong-tien/' + (s ? `?${s}` : '');
  },
  /** File hướng dẫn công cụ Tính dòng tiền (public/tai-lieu/) */
  huongDanTinhDongTien: () => '/tai-lieu/huong-dan-tinh-dong-tien-v3.docx',
  heThongGiaoDien: () => '/he-thong-giao-dien/',
  veChungToi: () => '/ve-chung-toi/',
  mienTru: () => '/mien-tru-trach-nhiem/',
  baoMat: () => '/chinh-sach-bao-mat/',
  lienHe: () => '#lien-he',
} as const;

/** Tab đang sáng trên menu chính. */
export type NavKey = 'home' | 'goc-nhin' | 'hub' | 'tra-cuu' | 'kho-cong-cu' | null;

/** Liên kết ngoài lấy từ mục "Chân trang" trong quản trị. Chưa có số thì về ô liên hệ ở chân trang. */
const digits = (s: string) => s.replace(/[^\d+]/g, '');
export const contact = {
  zalo: (zalo: string) => (digits(zalo) ? `https://zalo.me/${digits(zalo).replace(/^\+84/, '0')}` : '#lien-he'),
  tel: (hotline: string) => (digits(hotline) ? `tel:${digits(hotline)}` : '#lien-he'),
  mail: (email: string) => (email.trim() ? `mailto:${email.trim()}` : '#lien-he'),
};
