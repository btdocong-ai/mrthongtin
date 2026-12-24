/**
 * Content collections. Schema ở đây phải khớp 100% với .pages.yml (Pages CMS).
 * Mỗi bản ghi có trường `slug` trùng tên file: Pages CMS lưu tham chiếu bằng slug này.
 */
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { KHU, KET_LUAN, MUC_DICH, TAM_TIEN, LOAI_HINH, TINH_TRANG } from './lib/labels';

/** Ngày từ Pages CMS lưu dạng chuỗi yyyy-MM-dd */
const date = z.coerce.date();
const str = z.string().default('');

/** Cụm SEO (thay Yoast/RankMath): để trống thì tự lấy tiêu đề, sapo, ảnh bìa. */
const seo = z
  .object({
    title: str,        // seo_title, nên dưới 60 ký tự
    description: str,  // seo_description, 140–160 ký tự
    ogImage: str,      // og_image 1200×630, WebP/JPG
    noindex: z.boolean().default(false),
  })
  .default({ title: '', description: '', ogImage: '', noindex: false });

const verdict = z.object({
  quote: z.string(),
  conclusion: z.enum(KET_LUAN),
  updated: date.optional(),
});

const khuVuc = defineCollection({
  loader: glob({ base: './src/content/khu-vuc', pattern: '*.yml' }),
  schema: z.object({
    slug: z.enum(KHU),
    name: z.string(),
    districts: z.string(),
    order: z.number().default(0),
    updatedLabel: str,
    titleLead: z.string(),
    titleEm: str,
    titleTail: str,
    lede: z.string(),
    stats: z.array(z.object({ label: z.string(), value: z.string(), note: str })).default([]),
    /** Chú thích nguồn/mốc số liệu dưới 4 chỉ số (vd: Số liệu thị trường tổng hợp đến T12/2026) */
    statsNote: str,
    /** Thẻ khu ở khối "Hub khu vực" trang chủ (có ô này mới hiện; thứ tự theo order) */
    homeHub: z
      .object({
        title: z.string(),
        desc: z.string(),
        color: z.string(),
        soft: z.string(),
        direction: z.enum(['dong', 'tay', 'nam', 'bac']),
      })
      .optional(),
    /** Sơ đồ minh hoạ hạ tầng (khu-dong: có sông chéo; khu-nam: sông dọc) */
    mapStyle: z.enum(['khu-dong', 'khu-nam']).default('khu-dong'),
    capitalTiers: z
      .array(
        z.object({
          tamTien: z.enum(TAM_TIEN),
          title: z.string(),
          desc: str,
          projects: z.array(reference('du-an')).default([]),
        }),
      )
      .default([]),
    quarterlyPrices: z.array(z.object({ quarter: z.string(), price: z.number() })).default([]),
    expert: z.object({ quote: z.string(), points: z.array(z.string()).default([]) }).optional(),
    seo,
    sample: z.boolean().default(false),
  }),
});

const haTang = defineCollection({
  loader: glob({ base: './src/content/ha-tang', pattern: '*.yml' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    khu: reference('khu-vuc'),
    status: z.enum(['da-xong', 'dang-lam', 'chuan-bi']),
    desc: z.string(),
    year: str,
    order: z.number().default(0),
    projects: z.array(reference('du-an')).default([]),
    sample: z.boolean().default(false),
  }),
});

const duAn = defineCollection({
  loader: glob({ base: './src/content/du-an', pattern: '*.md' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    khu: reference('khu-vuc'),
    district: z.string(),
    /** Tỉnh/thành theo địa giới mới (2025), ví dụ Hà Nội, Quảng Ninh, TP.HCM */
    province: z.string(),
    address: str,
    developer: z.string().default('Đang cập nhật'),
    types: z.array(z.enum(LOAI_HINH)).min(1),
    status: z.enum(TINH_TRANG),
    /** Để trống = giá đang cập nhật */
    priceFrom: z.number().optional(),
    priceTo: z.number().optional(),
    pricePerM2: z.number().optional(),
    handover: str,
    scale: str,
    area: str,
    density: str,
    legal: str,
    score: z.number().min(0).max(10).optional(),
    /** Để trống = hồ sơ cơ bản, chưa thẩm định (không vào các công cụ chấm điểm) */
    gates: z.object({ phapLy: z.number().min(1).max(5), haTang: z.number().min(1).max(5), dongTien: z.number().min(1).max(5) }).optional(),
    units: z.array(z.object({ type: z.string(), area: z.number(), pricePerM2: z.number() })).default([]),
    serviceFee: z.number().optional(),
    commuteMinutes: z.number().optional(),
    sampleUnitPrice: z.number().optional(),
    /** Giá thuê THẬT của căn mẫu, từ – đến (triệu/tháng). Để trống thì web ghi "Ước tính chung" và không dùng dòng tiền để chấm */
    rentFrom: z.number().positive().optional(),
    rentTo: z.number().positive().optional(),
    /** Nguồn và ngày cập nhật giá thuê, hiện cạnh con số */
    rentSource: str,
    rentDate: date.optional(),
    /** Đơn giá tr/m² tách riêng căn hộ và thấp tầng */
    giaCanHo: z.object({ m2Tu: z.number(), m2Den: z.number() }).optional(),
    giaThapTang: z.object({ m2Tu: z.number(), m2Den: z.number() }).optional(),
    pros: z.array(z.string()).default([]),
    cons: z.array(z.string()).default([]),
    progress: z.array(z.object({ label: z.string(), percent: z.number().min(0).max(100) })).default([]),
    progressNote: str,
    siteVisit: date.optional(),
    verdict: verdict.optional(),
    infra: z.array(reference('ha-tang')).default([]),
    compare: z.array(reference('du-an')).default([]),
    compareArticle: reference('bai-phan-tich').optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    gallery: z.array(z.object({ image: str, label: z.string(), alt: str })).default([]),
    updated: date.optional(),
    /** Nguồn nhập dữ liệu (nội bộ, không hiện trên web) */
    source: str,
    seo,
    sample: z.boolean().default(false),
  }),
});

const articleBase = z.object({
  slug: z.string(),
  title: z.string(),
  lede: z.string(),
  kind: z.enum(['bai-tru-cot', 'case-study', 'phan-tich', 'phuong-phap', 'so-sanh', 'diem-tru', 'bang-gia']).default('phan-tich'),
  date: date,
  updated: date.optional(),
  /** Web tự tính theo số chữ (lib/data.ts), không nhập tay */
  readingTime: z.number().default(1),
  cover: str,
  coverLabel: str,
  coverAlt: str,
  summary: z.array(z.string()).default([]),
  takeaways: z.array(z.string()).default([]),
  khu: z.array(reference('khu-vuc')).default([]),
  relatedProjects: z.array(reference('du-an')).default([]),
  seo,
  sample: z.boolean().default(false),
});

/** Chuyên đề (chuyên mục con) của Góc nhìn: anh tự thêm/sửa trong Pages CMS. */
const chuyenDe = defineCollection({
  loader: glob({ base: './src/content/chuyen-de', pattern: '*.yml' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    desc: str,
    icon: z.enum(['pin', 'calc', 'building', 'doc', 'chart', 'shield', 'key', 'scale', 'bulb', 'compass']).default('doc'),
    order: z.number().default(0),
  }),
});

const gocNhin = defineCollection({
  loader: glob({ base: './src/content/goc-nhin', pattern: '*.md' }),
  schema: articleBase.extend({
    chuyenDe: reference('chuyen-de'),
    verdict: verdict.optional(),
    mucDich: z.array(z.enum(MUC_DICH)).default([]),
    tamTien: z.array(z.enum(TAM_TIEN)).default([]),
    featured: z.boolean().default(false),
  }),
});

const baiPhanTich = defineCollection({
  loader: glob({ base: './src/content/bai-phan-tich', pattern: '*.md' }),
  schema: articleBase.extend({
    duAn: reference('du-an'),
    topic: str,
    /** Bài Điểm trừ: số điểm trừ, hiện trong vòng tròn của ảnh bìa nhãn Điểm trừ */
    soDiem: z.number().int().min(1).max(99).optional(),
    series: z.object({ name: z.string(), order: z.number(), total: z.number() }).optional(),
    visited: z.boolean().default(false),
    verdict: verdict.optional(),
    readNext: z
      .object({
        next: reference('bai-phan-tich').optional(),
        sameTopic: reference('bai-phan-tich').optional(),
        sameArea: reference('bai-phan-tich').optional(),
        compare: reference('bai-phan-tich').optional(),
      })
      .default({}),
  }),
});

export const collections = {
  'khu-vuc': khuVuc,
  'ha-tang': haTang,
  'du-an': duAn,
  'chuyen-de': chuyenDe,
  'goc-nhin': gocNhin,
  'bai-phan-tich': baiPhanTich,
};
