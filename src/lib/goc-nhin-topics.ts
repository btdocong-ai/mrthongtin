import type { NavIcon } from './nav';
import { routes } from './routes';

export interface GocNhinTopicDef {
  slug: string;
  title: string;
  shortDesc: string;
  desc: string;
  icon: NavIcon;
  isNew?: boolean;
}

/** 5 chuyên mục chuẩn trong "Góc nhìn Mr.Thông tin" (dùng chung cho Header, Mobile, Trang chủ Góc nhìn và trang Thư mục). */
export const GOC_NHIN_TOPICS: GocNhinTopicDef[] = [
  {
    slug: 'quy-hoach-chu-ky',
    title: 'Quy hoạch & Chu kỳ',
    shortDesc: 'Thị trường đang ở đâu, hạ tầng nào chạy thật',
    desc: 'Thị trường đang ở đâu, hạ tầng nào chạy thật, khi nào nên xuống tiền.',
    icon: 'pin',
  },
  {
    slug: 'bai-toan-dong-tien',
    title: 'Tiền đi về đâu?',
    shortDesc: 'Vay bao nhiêu, cho thuê bù được bao nhiêu',
    desc: 'Vay bao nhiêu, cho thuê bù được bao nhiêu, chịu được sốc lãi suất không.',
    icon: 'coins',
  },
  {
    slug: 'tham-dinh-thuc-dia',
    title: 'Mục tận sở thị',
    shortDesc: 'Đi tận nơi: cổng ra, nắng chiều, tiện ích thật',
    desc: 'Đi tận nơi: Cổng ra, nắng chiều, tiện ích thật so với phối cảnh.',
    icon: 'building',
  },
  {
    slug: 'goc-khuat-kinh-nghiem',
    title: 'Chuyện quanh ta',
    shortDesc: 'Điều sale ít nói, bẫy hợp đồng, kinh nghiệm',
    desc: 'Điều sale ít nói, bẫy hợp đồng, bài học từ khách đã mua.',
    icon: 'doc',
  },
  {
    slug: 'doc-bao-cung-toi',
    title: 'Đọc báo cùng tôi',
    shortDesc: 'Tin BĐS trên báo: tin đáng tin, con số cần kiểm',
    desc: 'Tin BĐS trên báo: Tin nào đáng tin, con số nào cần kiểm lại.',
    icon: 'eye',
    isNew: true,
  },
];

export const GOC_NHIN_TOPIC_MAP = new Map(GOC_NHIN_TOPICS.map((t) => [t.slug, t]));

export function getTopicLabel(slug: string, fallback?: string): string {
  return GOC_NHIN_TOPIC_MAP.get(slug)?.title ?? fallback ?? slug;
}

export function getTopicHref(slug: string): string {
  return routes.chuyenDe(slug);
}

/** Minh họa SVG nét biên tập cho 5 thẻ chuyên đề Góc nhìn. */
export const GOC_NHIN_TOPIC_ART: Record<string, string> = {
  'quy-hoach-chu-ky': `<svg viewBox="0 0 240 135" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="240" height="135" fill="#E9EDF3"/>
    <path d="M0 34H240M0 78H240M0 112H240M48 0V135M116 0V135M182 0V135" stroke="#CBD5E1" stroke-width="1.5"/>
    <path d="M-8 94C42 90 66 44 122 48C178 52 196 22 250 18" stroke="#E0B442" stroke-width="12" stroke-linecap="round"/>
    <path d="M-8 94C42 90 66 44 122 48C178 52 196 22 250 18" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="8 7" stroke-linecap="round"/>
    <g transform="translate(88 20)">
      <path d="M18 0C8.06 0 0 7.94 0 17.73C0 30.8 18 48 18 48C18 48 36 30.8 36 17.73C36 7.94 27.94 0 18 0Z" fill="#0F172A"/>
      <circle cx="18" cy="17.5" r="7" fill="#E0B442"/>
    </g>
    <g transform="translate(150 68)">
      <circle cx="24" cy="24" r="21" fill="#FFFFFF" fill-opacity="0.7" stroke="#0F172A" stroke-width="3"/>
      <path d="M24 12V24L33 29" stroke="#0F172A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M24 0V6M48 24H42" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round"/>
    </g>
  </svg>`,
  'bai-toan-dong-tien': `<svg viewBox="0 0 240 135" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="240" height="135" fill="#FBF6E9"/>
    <rect x="44" y="42" width="54" height="93" rx="3" fill="#0F172A"/>
    <g fill="#E0B442">
      <rect x="54" y="54" width="9" height="11" rx="1.5"/>
      <rect x="70" y="54" width="9" height="11" rx="1.5"/>
      <rect x="54" y="74" width="9" height="11" rx="1.5"/>
      <rect x="70" y="74" width="9" height="11" rx="1.5"/>
      <rect x="54" y="94" width="9" height="11" rx="1.5"/>
      <rect x="70" y="94" width="9" height="11" rx="1.5"/>
      <rect x="54" y="114" width="9" height="11" rx="1.5"/>
      <rect x="70" y="114" width="9" height="11" rx="1.5"/>
    </g>
    <g transform="translate(106 88)">
      <ellipse cx="21" cy="37" rx="20" ry="7" fill="#B8891F"/>
      <rect x="1" y="25" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="25" rx="20" ry="7" fill="#E0B442"/>
      <rect x="1" y="13" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="13" rx="20" ry="7" fill="#E0B442"/>
      <rect x="1" y="1" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="1" rx="20" ry="7" fill="#F4D37A"/>
    </g>
    <g transform="translate(152 60)">
      <ellipse cx="21" cy="65" rx="20" ry="7" fill="#B8891F"/>
      <rect x="1" y="53" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="53" rx="20" ry="7" fill="#E0B442"/>
      <rect x="1" y="41" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="41" rx="20" ry="7" fill="#E0B442"/>
      <rect x="1" y="29" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="29" rx="20" ry="7" fill="#E0B442"/>
      <rect x="1" y="17" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="17" rx="20" ry="7" fill="#E0B442"/>
      <rect x="1" y="5" width="40" height="12" fill="#C89B2B"/>
      <ellipse cx="21" cy="5" rx="20" ry="7" fill="#F4D37A"/>
    </g>
    <path d="M114 78L150 48L170 55L206 18" stroke="#0F172A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M192 17H207V32" stroke="#0F172A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  'tham-dinh-thuc-dia': `<svg viewBox="0 0 240 135" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="240" height="135" fill="#EDF1F5"/>
    <path d="M22 14H156M48 0V135M48 14L28 32M48 14L72 30" stroke="#D4A637" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M36 30H60M36 52H60M36 74H60M36 96H60" stroke="#D4A637" stroke-width="2.5"/>
    <path d="M138 14V58" stroke="#64748B" stroke-width="2"/>
    <rect x="92" y="50" width="90" height="85" rx="2" fill="#FFFFFF" stroke="#64748B" stroke-width="2.5"/>
    <path d="M92 72H182M92 94H182M92 116H182M114 50V135M137 50V135M160 50V135" stroke="#94A3B8" stroke-width="2"/>
    <g transform="translate(178 68)">
      <path d="M6 20C6 12.27 12.27 6 20 6C27.73 6 34 12.27 34 20H6Z" fill="#D4A637"/>
      <rect x="3" y="19" width="34" height="5" rx="2.5" fill="#B8891F"/>
      <path d="M4 67V42C4 34 11 29 20 29C29 29 36 34 36 42V67H4Z" fill="#0F172A"/>
    </g>
  </svg>`,
  'goc-khuat-kinh-nghiem': `<svg viewBox="0 0 240 135" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="240" height="135" fill="#F2F3F5"/>
    <rect x="52" y="14" width="84" height="106" rx="5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
    <rect x="66" y="28" width="56" height="6" rx="3" fill="#CBD5E1"/>
    <rect x="66" y="42" width="56" height="5" rx="2.5" fill="#E2E8F0"/>
    <rect x="66" y="54" width="46" height="5" rx="2.5" fill="#E2E8F0"/>
    <rect x="66" y="66" width="54" height="5" rx="2.5" fill="#E2E8F0"/>
    <rect x="66" y="78" width="40" height="5" rx="2.5" fill="#E2E8F0"/>
    <rect x="66" y="92" width="48" height="5" rx="2.5" fill="#E2E8F0"/>
    <g transform="translate(118 42)">
      <circle cx="30" cy="30" r="26" fill="#FFFFFF" fill-opacity="0.72" stroke="#0F172A" stroke-width="5.5"/>
      <path d="M18 30H42M22 40H36" stroke="#0F172A" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M49 49L72 72" stroke="#0F172A" stroke-width="7" stroke-linecap="round"/>
    </g>
    <g transform="translate(174 12)">
      <path d="M22 2L43 39H1L22 2Z" fill="#E0B442"/>
      <path d="M22 14V26" stroke="#0F172A" stroke-width="4" stroke-linecap="round"/>
      <circle cx="22" cy="33" r="2.6" fill="#0F172A"/>
    </g>
  </svg>`,
  'doc-bao-cung-toi': `<svg viewBox="0 0 240 135" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="240" height="135" fill="#0F172A"/>
    <g transform="translate(36 28)">
      <rect width="136" height="84" rx="5" fill="#F8FAFC"/>
      <rect x="12" y="14" width="60" height="44" rx="4" fill="#CBD5E1"/>
      <path d="M20 50L34 34L44 45L54 36L64 50H20Z" fill="#64748B"/>
      <rect x="82" y="16" width="42" height="7" rx="3" fill="#0F172A"/>
      <rect x="82" y="30" width="42" height="5" rx="2.5" fill="#CBD5E1"/>
      <rect x="82" y="41" width="38" height="5" rx="2.5" fill="#CBD5E1"/>
      <rect x="82" y="52" width="32" height="5" rx="2.5" fill="#E0B442"/>
      <rect x="12" y="66" width="112" height="5" rx="2.5" fill="#CBD5E1"/>
    </g>
    <g transform="translate(158 10)" stroke="#E0B442" stroke-width="3">
      <circle cx="14" cy="14" r="11"/>
      <circle cx="44" cy="14" r="11"/>
      <path d="M25 14H33" stroke-linecap="round"/>
    </g>
    <g transform="translate(178 48) rotate(36)">
      <rect x="0" y="0" width="14" height="50" rx="2" fill="#E0B442"/>
      <rect x="0" y="0" width="14" height="10" rx="1.5" fill="#F8FAFC"/>
      <path d="M0 50L7 64L14 50H0Z" fill="#CBD5E1"/>
      <path d="M5 60L7 64L9 60H5Z" fill="#0F172A"/>
    </g>
  </svg>`,
};

/** Hình minh hoạ theo chuyên mục, dùng khi bài chưa có ảnh bìa thật (cắt phủ kín khung) */
export const topicArt = (slug: string) =>
  (GOC_NHIN_TOPIC_ART[slug] ?? GOC_NHIN_TOPIC_ART['quy-hoach-chu-ky']).replace(/<svg (?![^>]*preserveAspectRatio)/, '<svg preserveAspectRatio="xMidYMid slice" ');
