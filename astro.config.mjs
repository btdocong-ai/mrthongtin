// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import headingIdsVi from './src/lib/remark-heading-ids.mjs';

export default defineConfig({
  site: 'https://mrthongtin.com',
  output: 'static',
  trailingSlash: 'ignore',
  devToolbar: { enabled: false }, // thanh công cụ dev che thanh tab dưới trên điện thoại
  build: { format: 'directory' },
  // Tải ngầm trang trước khi bấm: link nào hiện trên màn hình thì tải trước HTML của trang đó (ưu tiên thấp,
  // tự tắt khi mạng 2G hoặc bật tiết kiệm dữ liệu). Mục menu chính tải ngay khi vào web, xem Header.astro.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  integrations: [
    sitemap({
      // Trang nội bộ và trang chuyển hướng không đưa vào sitemap
      filter: (page) =>
        !page.includes('/he-thong-giao-dien') &&
        !/\/(du-an|so-sanh)\//.test(page) &&
        !/\/404\/?$/.test(page) &&
        !/\.com\/(hub-khu-(dong|tay|nam|bac)|tinh-dong-tien)\/?$/.test(page),
    }),
  ],
  // Đường dẫn ngắn → đường dẫn chuẩn theo bản giao diện đã chốt
  redirects: {
    '/hub-khu-dong': '/hub/khu-dong',
    '/hub-khu-tay': '/hub/khu-tay',
    '/hub-khu-nam': '/hub/khu-nam',
    '/hub-khu-bac': '/hub/khu-bac',
    '/tinh-dong-tien': '/kho-cong-cu/tinh-dong-tien',
  },
  markdown: { processor: satteri({ hastPlugins: [headingIdsVi()] }) },
  vite: { plugins: [tailwindcss()] },
});
