import settings from '@/data/settings.json';
import { contact } from './routes';

export const SITE_URL = 'https://mrthongtin.com';
export { settings };

/** Ảnh đại diện đã thu nhỏ (tạo lúc build ở pages/anh/[file].webp.ts): 192 cho ô tròn, 800 cho khung chân dung lớn. */
export const AVATAR_WIDTHS = [192, 800] as const;
export const avatar = (w: (typeof AVATAR_WIDTHS)[number]) => {
  const src = settings.author.avatar;
  if (!src.startsWith('/')) return src; // chưa có ảnh, hoặc link ảnh ngoài: giữ nguyên
  const id = src.split('/').pop()!.replace(/\.\w+$/, '').replace(/[^\w-]/g, '').slice(-10);
  return `/anh/avatar-${w}-${id}.webp`;
};

/** Đường dẫn liên hệ đã tính sẵn từ settings.json (mục "Chân trang" trong Pages CMS). */
export const links = {
  zalo: contact.zalo(settings.footer.zalo),
  tel: contact.tel(settings.footer.hotline),
  mail: contact.mail(settings.footer.email),
  isZaloExternal: contact.zalo(settings.footer.zalo).startsWith('http'),
};

/** Chữ hiển thị khi chưa điền số. */
export const display = {
  hotline: settings.footer.hotline || '[số của anh]',
  zalo: settings.footer.zalo || '[số của anh]',
  email: settings.footer.email || '[email của anh]',
};
