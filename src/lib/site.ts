import settings from '@/data/settings.json';
import { contact } from './routes';

export const SITE_URL = 'https://mrthongtin.com';
export { settings };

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
