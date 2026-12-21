/**
 * Nạp & chuẩn hoá dữ liệu tiến độ thực tế 199 dự án từ src/data/tien-do-du-an.json
 * (đồng bộ từ tien-do-199-du-an-chuan-timeline-v4.json, khớp theo slug chuẩn).
 */
import rawTimeline from '@/data/tien-do-du-an.json';

export type MilestoneStatus = 'completed' | 'active' | 'upcoming';

export interface TimelineMilestone {
  period: string;
  status: MilestoneStatus;
  title: string;
  detail: string;
  mediaUrl?: string;
}

export interface ConstructionDetailSection {
  title: string;
  lead?: string;
  items?: string[];
}

export interface ConstructionDetails {
  heading: string;
  sections: ConstructionDetailSection[];
}

export interface TimelineRecord {
  stt?: number;
  slug: string;
  name: string;
  hub?: string;
  zoneKey?: string;
  csvStatus?: string;
  currentStatus?: string;
  handoverTarget?: string;
  keyHighlights?: string[];
  dataLevel?: string;
  needsFieldVerification: boolean;
  updatedAt?: string;
  sourceNote?: string;
  buyerChecklist?: string[];
  milestones: TimelineMilestone[];
  constructionDetails?: ConstructionDetails;
  sourceUrls?: string[];
  csvStatusConflict?: string;
  prosCons?: string;
}

export const EXCLUDED_PROJECT_SLUGS = new Set([
  'du-an-mau-dong-anh',
  'du-an-mau-tu-son',
]);

export const isExcludedSlug = (slug: string): boolean => EXCLUDED_PROJECT_SLUGS.has(slug);

const ALL_RECORDS: TimelineRecord[] = (rawTimeline as TimelineRecord[]).filter(
  (item) => item && typeof item.slug === 'string' && !isExcludedSlug(item.slug),
);

const TIMELINE_MAP = new Map<string, TimelineRecord>(
  ALL_RECORDS.map((item) => [item.slug, item]),
);

export const getAllTimelineRecords = (): TimelineRecord[] => ALL_RECORDS;

export const getTimelineBySlug = (slug: string): TimelineRecord | undefined =>
  isExcludedSlug(slug) ? undefined : TIMELINE_MAP.get(slug);

/** Tách chuỗi "Ưu: ... Nhược: ..." thành 2 phần riêng để render UI rõ ràng. */
export function parseProsCons(raw = ''): { pro: string; con: string } {
  const cleaned = raw.trim();
  if (!cleaned) return { pro: '', con: '' };
  const match = cleaned.match(/^Ưu:\s*([\s\S]*?)\s*Nhược:\s*([\s\S]*)$/i);
  if (match) {
    return {
      pro: match[1].trim(),
      con: match[2].trim(),
    };
  }
  return { pro: cleaned, con: '' };
}

/** Chỉ cho phép link http/https an toàn khi hiển thị mediaUrl hoặc sourceUrls */
export function safeExternalUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

export function isImageMediaUrl(url: string): boolean {
  return /\.(jpg|jpeg|png|webp|gif|avif)(\?|$)/i.test(url);
}

export function isVideoMediaUrl(url: string): boolean {
  return /(youtube\.com|youtu\.be|vimeo\.com)/i.test(url);
}
