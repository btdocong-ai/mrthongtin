/**
 * Ảnh đại diện bản nhỏ, tự tạo lúc build từ ảnh tải lên trong CMS (settings.author.avatar), dùng sharp có sẵn của Astro.
 * Đổi ảnh trong CMS thì tên file đổi theo nên không dính bộ nhớ đệm cũ. Link lấy từ `avatar` trong lib/site.ts.
 */
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { settings, avatar, AVATAR_WIDTHS } from '@/lib/site';

export const getStaticPaths = () =>
  settings.author.avatar.startsWith('/')
    ? AVATAR_WIDTHS.map((w) => ({ params: { file: avatar(w).split('/').pop()!.replace('.webp', '') }, props: { w } }))
    : [];

export const GET: APIRoute = async ({ props }) => {
  const buf = await sharp(`public${settings.author.avatar}`).rotate().resize({ width: props.w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/webp' } });
};
