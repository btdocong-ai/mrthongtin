# mrthongtin.com · Quy chuẩn dự án

Web phân tích BĐS Hà Nội của **Mr Thông tin** (Minh Thông). Slogan: **Thông thị trường, vững dòng tiền**.
Mục tiêu (funnel-first, không làm kiểu sàn rao vặt): người đọc tin số liệu → tự tính dòng tiền → nhắn Zalo / đặt tư vấn 1-1.
Nguồn thiết kế: `_handoff/` (gitignored, chỉ có trên máy anh). Đối chiếu giao diện: `_handoff/ban-giao-web-mrthongtin/xem-thu/{may-tinh,dien-thoai}/<route>/index.html`.

## Công nghệ
- Astro 7 (`output: 'static'`, Markdown qua Sätteri), Tailwind 4 (`@tailwindcss/vite`), `@astrojs/sitemap`, `@astrojs/markdown-satteri` (có sẵn trong Astro). **Không cài thêm thư viện khi chưa hỏi anh.**
- `site: 'https://mrthongtin.com'`, KHÔNG `base`. `public/CNAME` = `mrthongtin.com`. `public/robots.txt`.
- Deploy: `.github/workflows/deploy.yml` → GitHub Pages khi push `main`. Biến tuỳ chọn: `PUBLIC_GA4_ID`, `PUBLIC_CLARITY_ID` (Actions variables).
- CMS: Pages CMS `.pages.yml` sửa `src/content/**`, `src/data/settings.json`, `src/data/navigation.json`. **Schema `.pages.yml` phải khớp `src/content.config.ts`.** Tham chiếu lưu bằng `slug` (= tên file).
- Form: Web3Forms (`settings.forms.web3formsAccessKey`), luôn có nút Zalo dự phòng (`LeadForm.astro`).
- Dev: `npm run dev` (4321; sau khi thêm collection/đổi config phải khởi động lại). Build: `npm run build`.
- Dev toolbar tắt (che thanh tab dưới).

## Đã chốt với anh (ghi đè handoff nếu khác)
- Astro thay Next.js. Tên miền `.com`.
- **Chữ trên nút vàng = xanh than `#0F172A`** (AA 6,95:1).
- Menu 5 tab (sửa trong `navigation.json`): Trang chủ · Góc nhìn Mr.Thông tin · Hub khu vực ▾ · Tra cứu dự án · Kho công cụ. Tab sáng tự tính theo URL (`lib/nav.ts`). Điện thoại: thanh tab dưới + menu 3 gạch + tìm kiếm toàn màn hình (Ctrl K).
- Tên mục: "Góc nhìn Mr.Thông tin". Chuyên đề (collection `chuyen-de`): Quy hoạch & Chu kỳ, Bài toán Dòng tiền, Thẩm định Thực địa, Góc khuất & Kinh nghiệm.
- Route chuẩn theo bản giao diện. Đường dẫn ngắn: `/hub-khu-*`, `/tinh-dong-tien` (redirect config), `/du-an/{slug}`, `/so-sanh/{slug}` (trang redirect noindex).
- Dòng tiền trang Tính dòng tiền: 3 thẻ KPI (dòng tiền tháng đầu, trả NH tháng đầu, tiền mặt cần có).

## Màu (`src/styles/tokens.css`)
navy `#0F172A` · gold `#C89B2B` · champagne `#E0B442` · gold-press `#B8891F` · ink-2 `#475569` · muted `#64748B` · bg `#F8FAFC` · surface `#FFF` · gold-ink `#8A6A1C` · gold-tint `#FBF6E9` · pos `#15803D` / neg `#B42318` · line `rgba(15,23,42,.08)`.
- Không chữ vàng cỡ nhỏ trên nền trắng. Nền navy: chữ trắng, phụ `#94A3B8`, nhấn `#E0B442`.
- **Editorial Reading Mode** (`/goc-nhin/**`, BaseLayout `mode="editorial"` → `.mode-editorial`): nền `#F7F6F2`, nhấn `#B85D43`, nền nhạt `#F4E9E4`.

## Chữ, hình khối
Plus Jakarta Sans (tiêu đề, số `tabular-nums`) · Be Vietnam Pro (thân 18/17px, 1,7) · Caveat tạm cho chữ ký. h1/h2/h3 44/28/20 → 28/24/18 (<760px). Bo 24/16/12/pill. Container 1200, lề 24/16. Nút ≥44px. Breakpoint duy nhất `max-width:760px`. Lưới dùng `minmax(0,1fr)`. Kiểm 360/390/412 không tràn.
Logo dùng nguyên file `public/assets/logo/` (không vẽ lại/đổi màu).

## CSS (`src/styles/global.css`, mọi file trong `layer(components)`)
`site.css` (port chung-ban-2.css) → `mobile.css` (port dien-thoai-ban-2.css) → `pages.css` (style riêng từng trang Bản 2, trích tự động) → `bangiao.css` (CSS 2 thẻ BanGiao, **chỉ có hiệu lực trong `.bg`**: Hồ sơ dự án, Bài phân tích, ExpertVerdict, ReadingPath) → `extras.css` (drawer, form, prose, editorial, sửa tràn mobile). Dùng lại class có sẵn trước khi viết mới.

## Cấu trúc
```
src/lib/routes.ts   MỌI link nội bộ (routes.*). Không viết tay "/..." trong component.
src/lib/nav.ts      menu + 4 hub (từ navigation.json + collection khu-vuc)
src/lib/data.ts     đọc collection, resolveMany, projectCashflow, unitRow, readingPathFor
src/lib/cashflow.ts simulate (gốc đều/trả đều, ưu đãi, sốc lãi, thuế 10% >100tr/năm), quick, fixOptions, fmt*
src/lib/seo.ts      seoProps (cụm seo), articleLd, faqLd
src/lib/labels.ts   enum + nhãn (kết luận, mục đích, tầm tiền, trạng thái)
src/data/settings.json   tác giả/ảnh đại diện, chân trang (hotline, zalo, email), forms, analytics, giả định dòng tiền
src/data/navigation.json menu chính, CTA, mục menu 3 gạch, cột Khám phá
src/components/layout   Header, TabBar, MobileMenu, SearchOverlay, FabCallZalo, Footer, Breadcrumb(+BreadcrumbList), Analytics, RedirectPage
src/components/chung    Icon, Avatar, Signature, SampleBadge, GateDots, ExpertVerdict, LeadForm
src/components/du-an|bai-viet|cong-cu|home   ProjectCard, ArticleCard, ReadingPath, CashFlowWidget, CashFlowQuick, HomeQuiz
src/pages/search.json.ts chỉ mục Ctrl K
```

## Content collections
`khu-vuc` (yml, 4 khu cố định) · `ha-tang` (yml, slug = neo `#` trên Hub) · `du-an` (md, body = Tổng quan) · `chuyen-de` (yml) · `goc-nhin` (md) · `bai-phan-tich` (md). Bản ghi mẫu có `sample: true` → nhãn "Số liệu mẫu". Mỗi dự án/khu/bài có cụm `seo {title, description, ogImage, noindex}`. Neo tiêu đề bài: `## Tiêu đề {#neo}` hoặc tự sinh không dấu (`src/lib/remark-heading-ids.mjs`).
- Dự án **hồ sơ cơ bản**: không có `gates` (chưa chấm ba cửa), `priceFrom` có thể trống (= "Đang cập nhật"). Thẻ/trang tự đổi cách hiện. Công cụ chấm điểm, so sánh, trợ lý, quiz chỉ dùng dự án đã thẩm định (`getDuAnDanhGia()` trong `lib/data.ts`). Loại hình/tình trạng: `LOAI_HINH`, `TINH_TRANG` trong `lib/labels.ts`.
- 93 dự án Hà Nội – Hưng Yên nhập từ salepro.com ngày 19/12/2026 (`source: salepro`), script ở `tools/nhap-du-an/` (tải API công khai → sinh md + ảnh WebP → đẩy R2 `du-an/`). Chạy lại sẽ ghi đè file có `source: salepro`, không đụng hồ sơ tự viết. Khi đã viết tay một hồ sơ nhập, xoá dòng `source` để khỏi bị ghi đè. **Dự án đã có hồ sơ thì không xoá, không tạo bản trùng**: khai báo trong `MERGE` của script, script chỉ cập nhật ảnh bìa + địa chỉ, chủ đầu tư, tình trạng, giá, diện tích, mật độ, pháp lý vào hồ sơ cũ (đang gộp: alumi → alumi-alluvia-city, vinhomes-ocean-park-1 → vinhomes-ocean-park). Không nhập bảng hàng, quỹ căn, liên hệ nhân viên, link Drive.

## Hạ tầng (đã dựng 19/12/2026)
- GitHub Pages (repo `btdocong-ai/mrthongtin`, build từ Actions, Enforce HTTPS) sau Cloudflare proxy (cam), SSL Full (strict), Always Use HTTPS, Bot Fight Mode, Always Online.
- Lỗi 526 = chứng chỉ GitHub hết hạn do proxy: tạm chuyển 4 A + CNAME www về DNS only, chờ GitHub cấp lại, bật cam lại.
- Email Routing: `lienhe@mrthongtin.com` → Gmail chủ web (MX/SPF/DKIM do Cloudflare khoá).
- Ảnh nội dung: Cloudflare R2 bucket `mrthongtin-media` (APAC) tại `https://img.mrthongtin.com/` (thư mục `du-an/`, `thuc-dia/`, `goc-nhin/`). Trong `.pages.yml` các ô cover/gallery/ogImage là ô dán link (string có pattern); avatar/chữ ký vẫn upload vào `public/uploads`.
- Logo, favicon, `og-default.jpg` để trong repo.

## SEO
Title/description/canonical/OG/Twitter tự sinh (BaseLayout). JSON-LD: Organization (mọi trang), BreadcrumbList, Article (bài), FAQPage (Có nên mua). Sitemap loại trừ trang nội bộ/redirect. Ảnh hero `loading=eager fetchpriority=high`, còn lại lazy. Ảnh tải lên: WebP, tên không dấu, có Alt.

## Đo lường
`Analytics.astro`: GA4 + Clarity (env → settings.analytics). `window.mrtTrack(name, params)`. Sự kiện: `zalo_click`, `form_submit_click`, `generate_lead`, `form_submit_fallback`, `cashflow_interact`, `quiz_complete`.

## Kiểm tra trước khi đẩy
`npm run build` · dò link chết trong `dist` (mọi href/src nội bộ + neo) · quét tràn ngang 360/390/412.

## Tiến độ
- [x] Phase 1–3: khung, dữ liệu + CMS, toàn bộ trang
- [x] Phase 4: workflow deploy; còn bước của anh: bật Pages, DNS, điền hotline/Zalo/email, key Web3Forms, ảnh thật
