/** Dựng dữ liệu có cấu trúc JSON-LD (Article, FAQPage) và tiêu đề/mô tả SEO từ bản ghi. */
import { SITE_URL, settings } from './site';

export const abs = (p: string) => new URL(p, SITE_URL).href;

export function articleLd(o: { title: string; description: string; url: string; image?: string; date: Date; updated?: Date }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: o.title,
    description: o.description,
    mainEntityOfPage: abs(o.url),
    image: [abs(o.image || '/assets/logo/icon-512.png')],
    datePublished: o.date.toISOString(),
    dateModified: (o.updated ?? o.date).toISOString(),
    inLanguage: 'vi-VN',
    author: { '@type': 'Person', name: settings.author.fullName, jobTitle: settings.author.title, url: SITE_URL },
    publisher: { '@type': 'Organization', name: settings.siteName, logo: { '@type': 'ImageObject', url: abs('/assets/logo/icon-512.png') } },
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

/** Props SEO cho BaseLayout từ cụm seo của bản ghi (rỗng thì lấy mặc định). */
export function seoProps(o: { title: string; description: string; image?: string; imageAlt?: string; seo?: { title: string; description: string; ogImage: string; noindex: boolean } }) {
  const s = o.seo;
  return {
    title: s?.title || o.title,
    rawTitle: Boolean(s?.title),
    description: clip(s?.description || o.description),
    image: s?.ogImage || o.image || undefined,
    imageAlt: o.imageAlt || o.title,
    noindex: s?.noindex ?? false,
  };
}

/** Mô tả cho thẻ meta: cắt gọn khoảng 160 ký tự theo ranh giới từ */
export const clip = (s: string, n = 160) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…');
