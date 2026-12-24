# mrthongtin.com · Quy chuẩn dự án

Web phân tích BĐS Hà Nội của **Mr Thông tin** (Minh Thông). Slogan: **Thông thị trường, vững dòng tiền**.
Mục tiêu (funnel-first, không làm kiểu sàn rao vặt): người đọc tin số liệu → tự tính dòng tiền → nhắn Zalo / đặt tư vấn 1-1.
Nguồn thiết kế: `_handoff/` (gitignored, chỉ có trên máy anh). Đối chiếu giao diện: `_handoff/ban-giao-web-mrthongtin/xem-thu/{may-tinh,dien-thoai}/<route>/index.html`.

## Công nghệ
- Astro 7 (`output: 'static'`, Markdown qua Sätteri), Tailwind 4 (`@tailwindcss/vite`), `@astrojs/sitemap`, `@astrojs/markdown-satteri` (có sẵn trong Astro). **Không cài thêm thư viện khi chưa hỏi anh.**
- `site: 'https://mrthongtin.com'`, KHÔNG `base`. `public/CNAME` = `mrthongtin.com`. `public/robots.txt`.
- Deploy: `.github/workflows/deploy.yml` → GitHub Pages khi push `main`. Biến tuỳ chọn: `PUBLIC_GA4_ID`, `PUBLIC_CLARITY_ID` (Actions variables).
- CMS: Pages CMS `.pages.yml` sửa `src/content/**`, `src/data/settings.json`, `src/data/navigation.json`. **Schema `.pages.yml` phải khớp `src/content.config.ts`.** Tham chiếu lưu bằng `slug` (= tên file).
- Form: Web3Forms (`settings.forms.web3formsAccessKey`), luôn có nút Zalo dự phòng (`DatLichTuVan.astro`).
- Dev: `npm run dev` (4321; sau khi thêm collection/đổi config phải khởi động lại). Build: `npm run build`.
- Dev toolbar tắt (che thanh tab dưới).

## Đã chốt với anh (ghi đè handoff nếu khác)
- Astro thay Next.js. Tên miền `.com`.
- **Chữ trên nút vàng = trắng `#FFFFFF`** (anh chốt 21/12/2026, thay quy định chữ xanh than cũ; `.btn-gold` trong `site.css`, hover nền champagne vẫn chữ trắng).
- **Chữ diễn giải đầu mỗi công cụ** (`.tool-head p`) nhỏ hơn chữ thân 20% (`calc(var(--body) * .8)` trong `site.css`, anh chốt 21/12/2026). Không đặt cỡ riêng cho từng trang.
- **Phiên bản công cụ** (anh chốt 21/12/2026): bản đầu 1.0.1; mỗi tính năng bổ sung +1 số giữa, mỗi lỗi sửa +1 số cuối (3 tính năng + 4 lỗi = 1.3.4); quá 10 tính năng lên số đầu, về x.0.1. Nhật ký ở `src/data/phien-ban-cong-cu.json` (khoá = đường dẫn trang), tính bằng `src/lib/tool-version.ts`, hiện nhãn `<ToolVersion />` trong h1 mọi trang công cụ. Nâng cấp tool nào thì thêm 1 dòng nhật ký, không sửa tay số bản.
- Menu 5 tab (sửa trong `navigation.json`): Trang chủ · Góc nhìn Mr.Thông tin · Hub khu vực ▾ · Tra cứu dự án ▾ (Tất cả dự án `/tra-cuu-du-an/`, Phân tích thực tế `/tra-cuu-du-an/bai-phan-tich/`; ô `children`) · Kho công cụ. Tab sáng tự tính theo URL (`lib/nav.ts`). Điện thoại: thanh tab dưới + menu 3 gạch + tìm kiếm toàn màn hình (Ctrl K).
- Nút nổi (`.fab`): **1 nút**, bấm mở ra Gọi điện và Nhắn Zalo, chỉ có trên điện thoại (anh chốt 24/12/2026). Tự ẩn khi đè lên ô nhập, nút bản đồ.
- **Mọi nút Zalo** chép sẵn tin nhắn rồi mới mở Zalo (`src/scripts/zalo-nhan.ts`, 24/12/2026): tin ghép từ `mrt-answers` + tên dự án (`data-zalo-du-an` trên khung trang hoặc trên `<select>`). Câu riêng: `data-zalo-msg`.
- **Bộ 3 câu trang chủ** (24/12/2026): khu và tầm giá là điều kiện bắt buộc, dự án đã chấm trước, rồi tới kho chưa chấm (`/goi-y.json`, chỉ tải khi khách trả lời). Bỏ dự án bán hết, không chèn khu khác, thiếu thì hiện ít hơn 3. Dự án chưa chấm: nhãn "Chưa thẩm định", chỉ giá từ và tình trạng.
- **Trang dự án** (24/12/2026): mở sẵn tab Tổng quan và Pháp lý; ẩn dòng, ô chỉ có "—" hoặc "Chưa chấm". So sánh mặc định khi `compare` trống: cùng khu, cùng loại hình, giá gần nhất.
- Tên mục: "Góc nhìn Mr.Thông tin". Chuyên đề (collection `chuyen-de`, tên phải trùng `lib/goc-nhin-topics.ts`): Quy hoạch & Chu kỳ, Tiền đi về đâu?, Mục tận sở thị, Chuyện quanh ta.
- Route chuẩn theo bản giao diện. Đường dẫn ngắn: `/hub-khu-*`, `/tinh-dong-tien` (redirect config), `/du-an/{slug}`, `/so-sanh/{slug}` (trang redirect noindex).
- Dòng tiền trang Tính dòng tiền: 3 thẻ KPI (dòng tiền tháng đầu, trả NH tháng đầu, tiền mặt cần có).

## Màu (`src/styles/tokens.css`)
navy `#0F172A` · gold `#C89B2B` · champagne `#E0B442` · gold-press `#B8891F` · ink-2 `#475569` · muted `#64748B` · bg `#F8FAFC` · surface `#FFF` · gold-ink `#8A6A1C` · gold-tint `#FBF6E9` · pos `#15803D` / neg `#B42318` · line `rgba(15,23,42,.08)`.
- Không chữ vàng cỡ nhỏ trên nền trắng. Nền navy: chữ trắng, phụ `#94A3B8`, nhấn `#E0B442`.
- **Góc nhìn** (`/goc-nhin/**`, BaseLayout `mode="editorial"` → `.mode-editorial`): từ 23/12/2026 dùng chung màu cả web (`--ed-*` trỏ về `--bg`, `--gold`, `--gold-tint`). Đỏ chỉ dùng cho số âm. Cụm Phong thủy (`.fs-ed`) và trang Về chúng tôi giữ tông riêng.
- **Trạng thái đang chọn**: navy đặc, chữ trắng, dùng `--sel-bg`, `--sel-ink`. Nút: vàng = hành động chính, `btn-line` viền xám = hành động phụ.

## Chữ, hình khối
Plus Jakarta Sans (tiêu đề, số `tabular-nums`) · Be Vietnam Pro (thân 18/17px, 1,7) · Caveat tạm cho chữ ký. h1/h2/h3 44/28/20 → 28/24/18 (<760px). Bo 24/16/12/pill. Container 1200, lề 24/16. Nút ≥44px. Breakpoint duy nhất `max-width:760px`. Lưới dùng `minmax(0,1fr)`. Kiểm 360/390/412 không tràn.
Logo dùng nguyên file `public/assets/logo/` (không vẽ lại/đổi màu).

## CSS (`src/styles/global.css`, mọi file trong `layer(components)`)
`site.css` (port chung-ban-2.css) → `mobile.css` (port dien-thoai-ban-2.css) → `pages.css` (style riêng từng trang Bản 2, trích tự động) → `extras.css` (form, prose, editorial, sửa tràn mobile). `bangiao.css` (**chỉ có hiệu lực trong `.bg`**) nằm ngoài `global.css`, chỉ Hồ sơ dự án, Bài phân tích, ExpertVerdict import. Dùng lại class có sẵn trước khi viết mới.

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
src/components/layout   Header, TabBar, SearchOverlay, FabCallZalo, Footer, Breadcrumb(+BreadcrumbList), Analytics, RedirectPage
src/components/chung    Icon, Avatar, Signature, SampleBadge, GateDots, ExpertVerdict, DatLichTuVan
src/components/du-an|bai-viet|cong-cu|home   ProjectCard, ArticleCard, ReadingPath, CashFlowWidget, CashFlowQuick, HomeQuiz
src/pages/search.json.ts chỉ mục Ctrl K
```

## Content collections
`khu-vuc` (yml, 4 khu Hà Nội + 3 Hub miền, cố định) · `ha-tang` (yml, slug = neo `#` trên Hub) · `du-an` (md, body = Tổng quan) · `chuyen-de` (yml) · `goc-nhin` (md) · `bai-phan-tich` (md). Bản ghi mẫu có `sample: true` → nhãn "Số liệu mẫu". Mỗi dự án/khu/bài có cụm `seo {title, description, ogImage, noindex}`. Neo tiêu đề bài: `## Tiêu đề {#neo}` hoặc tự sinh không dấu (`src/lib/remark-heading-ids.mjs`).
- Dự án **hồ sơ cơ bản**: không có `gates` (chưa chấm ba cửa), `priceFrom` có thể trống (= "Đang cập nhật"). Thẻ/trang tự đổi cách hiện. Công cụ chấm điểm, so sánh, trợ lý, quiz chỉ dùng dự án đã thẩm định (`getDuAnDanhGia()` trong `lib/data.ts`). Loại hình/tình trạng: `LOAI_HINH`, `TINH_TRANG` trong `lib/labels.ts`.
- 93 dự án Hà Nội – Hưng Yên nhập từ salepro.com ngày 19/12/2026 (`source: salepro`), script ở `tools/nhap-du-an/` (tải API công khai → sinh md + ảnh WebP → đẩy R2 `du-an/`). Chạy lại sẽ ghi đè file có `source: salepro`, không đụng hồ sơ tự viết. Khi đã viết tay một hồ sơ nhập, xoá dòng `source` để khỏi bị ghi đè. **Dự án đã có hồ sơ thì không xoá, không tạo bản trùng**: khai báo trong `MERGE` của script, script chỉ cập nhật ảnh bìa + địa chỉ, chủ đầu tư, tình trạng, giá, diện tích, mật độ, pháp lý vào hồ sơ cũ (đang gộp: alumi → alumi-alluvia-city, vinhomes-ocean-park-1 → vinhomes-ocean-park). Không nhập bảng hàng, quỹ căn, liên hệ nhân viên, link Drive.
- **3 Hub vùng miền** (19/12/2026): `mien-bac` (Quảng Ninh, Hải Phòng, Bắc Ninh, Ninh Bình, Phú Thọ, Thái Nguyên, Tuyên Quang), `mien-trung` (Thanh Hóa, Nghệ An, Quảng Trị, Đà Nẵng, Khánh Hòa), `mien-nam` (TP.HCM, Đồng Nai, Tây Ninh, An Giang): 103 dự án salepro vùng 2,4,5,6,7,8,9. `province` là chuỗi tự do theo **địa giới mới 2025** (Bình Dương, Vũng Tàu → TP.HCM; Long An → Tây Ninh; Phú Quốc → An Giang; Hà Nam → Ninh Bình; Vĩnh Phúc → Phú Thọ; Bắc Giang → Bắc Ninh). `isMien()` trong `labels.ts`: Hub miền ẩn bản đồ hạ tầng và giá theo quý, hiện khối "theo tỉnh thành". Menu Hub chia 2 nhóm Hà Nội / Toàn quốc. Số liệu Hub miền sinh bằng `tools/nhap-du-an/make-hubs.mjs`.
- Ảnh bìa dự án vùng miền: ưu tiên ảnh phối cảnh trên web chủ đầu tư (`tools/nhap-du-an/anh-chu-dau-tu.json`: Sun Group, Vinhomes market, Masterise, MIK, Khang Điền), tiếp theo là ảnh phối cảnh tổng tìm qua Google/Bing Ảnh đã xem tay (`anh-cand-*.json` = ứng viên, `anh-pick-*.json` = số thứ tự ảnh đã chọn), cuối cùng mới dùng ảnh bìa salepro (có chữ). Không dùng ảnh nội thất, sự kiện, bản đồ, ảnh có logo/dấu web (batdongsan `_wm`, url web đại lý in trên ảnh). Tra Google Ảnh hàng loạt bị chặn 429 sau ~35 lượt: tra chậm, không vượt CAPTCHA. Slug chuẩn: không dấu, bỏ hậu tố `tt/ct/-1`, thấp tầng thêm `-thap-tang`.
- Tra cứu có 6 nhóm lọc (Khu vực, Tỉnh thành, Chủ đầu tư, Loại hình, Khoảng giá, Tình trạng), lưu trên URL: `?khu=&tinh=&chu-dau-tu=&loai=&tam-tien=&tinh-trang=&q=` (`routes.traCuu`).
- **Cụm Phong thủy và xây dựng v2.0** (21/12/2026, gói `goi-phong-thuy-v2`): lõi `src/lib/fengshui-core.ts` + dữ liệu `src/data/phong-thuy/*.json` (Bát Trạch 8×8 + vi khí hậu Hà Nội, 3 hệ Lỗ Ban, Can Chi/Tam Tai/Kim Lâu/Hoang Ốc). 3 trang tông Editorial Architectural trong `.fs-ed` (`kho-cong-cu/_fs.css`: nền `#F5F2EB`, nhấn `#B85D43`, chữ `#232323`): `/kho-cong-cu/huong-nha-theo-tuoi/`, `/kho-cong-cu/thuoc-lo-ban/` (mới), `/kho-cong-cu/nam-dep-lam-nha/` (đổi tên "Tuổi mua nhà và mượn tuổi", giữ URL). Thẻ "Công cụ khác" dùng `FsSiblings.astro`. Hướng nhà nối sang Tra cứu bằng `routes.traCuu({ huong: "SE,E,S,N", loai })`: trang Tra cứu chỉ hiện dải thông báo + nút Zalo (hồ sơ dự án chưa có hướng từng căn, không lọc). Đã sửa so với gói gốc: ghi chú mẫu 810 mm thước 42,9 là cung Bản (gói ghi Tài); câu "tuổi bạn đời rất đẹp" chỉ hiện khi sạch cả 3 hạn; tránh chữ "undefined" ở kết luận ban công.
- **Phong thủy phần 2** (21/12/2026, gói `goi-phong-thuy-bo-sung-v2`): `src/lib/lunar-calendar-vn.ts` (lịch âm Hồ Ngọc Đức, đã sửa 3 dấu hiệu chỉnh Sóc của gói gốc), `src/lib/floor-unit-and-dates-core.ts`, dữ liệu `src/data/phong-thuy/{floor-unit,auspicious-dates}-data.json`. Trang `/kho-cong-cu/chon-tang-so-can/` (tầng hợp mệnh Hà Đồ + thực tế, đọc mã căn; bật "Tránh tầng tâm lý" thì loại 4, 13, 14 khỏi top 6) và `/kho-cong-cu/xem-ngay-dep/` (Cọc, Ký HĐMB, Nhập trạch; danh sách hoặc lịch tháng, bỏ ngày đã qua). Chọn tầng nối Tra cứu bằng `routes.traCuu({ tang: "18,12,17,8" })`, Tra cứu hiện cùng dải thông báo như `huong`. CSS dùng chung `.ct-switch`, `.fs-funnel` trong `_fs.css`.
- **Phong thủy phần 3** (21/12/2026, gói `goi-bo-sung-2-tool-phong-thuy-va-du-toan`): lõi `src/lib/fengshui-part3-core.ts` + `src/data/phong-thuy/{kitchen-altar-taboos,interior-colors-stairs,renovation-rates}-data.json`. Trang `/kho-cong-cu/bo-tri-bep-ban-tho/` (bếp tọa hung hướng cát, bàn thờ tọa cát hướng cát, chấm điểm 7 lỗi mặt bằng), `/kho-cong-cu/phoi-mau-noi-that/` (2 tab: màu 60-30-10 có HEX, `?tab=cau-thang` bậc Sinh–Lão–Bệnh–Tử). Dự toán sửa nhà (giữ URL `du-toan-sua-nha`) viết lại theo `estimateRenovationBudget` (4 loại công trình × 3 gói). Nút sang Dòng tiền: `routes.tinhDongTien({ noiThatTr, thangHoanThien, gia })` → `capexFurniture` (triệu), `fitoutAndLeaseUpMonths`, `gia` (tỷ); gói gốc gửi sai tên/đơn vị tham số nên đã sửa. Cụm Phong thủy đủ 8 công cụ.
- **Lịch sử giá theo quý · Bản 2.1.0** (21/12/2026): dữ liệu `src/data/lich-su-gia/series.json` (khoá `zone__type__segment__tier`, 21 quý, hiện là số liệu mẫu sinh từ chuỗi cũ) + `meta.json` (nguồn, `isSampleData`, mốc sự kiện; sửa trong CMS). Bộ tính `src/lib/price-history.ts`. Căn hộ 4 khu đồng bộ `quarterlyPrices` của Hub lúc build. Khi có số thật: thay `series.json`, bỏ tích "Đang là số liệu mẫu".

## Hạ tầng (đã dựng 19/12/2026)
- GitHub Pages (repo `btdocong-ai/mrthongtin`, build từ Actions, Enforce HTTPS) sau Cloudflare proxy (cam), SSL Full (strict), Always Use HTTPS, Bot Fight Mode, Always Online.
- Lỗi 526 = chứng chỉ GitHub hết hạn do proxy: tạm chuyển 4 A + CNAME www về DNS only, chờ GitHub cấp lại, bật cam lại.
- Email Routing: `lienhe@mrthongtin.com` → Gmail chủ web (MX/SPF/DKIM do Cloudflare khoá).
- Ảnh nội dung: Cloudflare R2 bucket `mrthongtin-media` (APAC) tại `https://img.mrthongtin.com/` (thư mục `du-an/`, `thuc-dia/`, `goc-nhin/`). Trong `.pages.yml` các ô cover/gallery/ogImage là ô dán link (string có pattern); avatar/chữ ký vẫn upload vào `public/uploads`.
- Logo, favicon, `og-default.jpg` để trong repo.

## SEO
Title/description/canonical/OG/Twitter tự sinh (BaseLayout). JSON-LD: Organization (mọi trang), BreadcrumbList, Article (bài), FAQPage (Có nên mua). Sitemap loại trừ trang nội bộ/redirect. Ảnh hero `loading=eager fetchpriority=high`, còn lại lazy. Ảnh tải lên: WebP, tên không dấu, có Alt.

## Tốc độ (23/12/2026)
- GA4, Clarity chỉ tải **sau khi trang tải xong** (hàng đợi có sẵn nên không mất sự kiện). Không đưa script ngoài vào `<head>`.
- Tải ngầm trang kế tiếp: `src/scripts/tai-ngam.ts` (thay prefetch của Astro). Chạy sau khi trang xong, 2 trang một lúc, tối đa 10 trang (điện thoại) / 24 (máy tính). Link không muốn tải ngầm: `data-prefetch="false"`.
- Khung kết quả công cụ (`.tool>.out`, `.fs-tool>.fs-out`) ẩn tới khi JS điền xong (class `cho-kq`) để trang không nhảy. Công cụ mới dùng lại 2 khung này.
- Ảnh đại diện: dùng `avatar(192)` / `avatar(800)` trong `lib/site.ts` (WebP tự tạo lúc build từ ảnh CMS), không dùng thẳng `settings.author.avatar` trong `<img>`.
- Thư viện nặng (maplibre) dùng `import()` động. Danh sách Kho công cụ có sẵn trong HTML, JS chỉ ẩn/hiện.

## Số liệu (23/12/2026, theo "Danh sách lỗi mrthongtin.com")
- **Một nguồn giả định**: `settings.cashflow` (lãi, kỳ hạn, `cachTra`, `tySuatThue` 2,6%/năm) dùng cho trang chủ, trang dự án, bài viết, công cụ. Không gõ tay lãi, giá thuê trong component.
- **Giá thuê**: giá thật nhập `rentFrom`, `rentTo` (triệu/tháng) kèm `rentSource`, `rentDate`; đọc qua `giaThueThat()`, tính theo mức giữa. Trống thì web ước tính bằng `thueUocTinh()`, ghi `UOC_TINH_CHUNG` và **không dùng dòng tiền để chấm "Hợp với anh chị"**. Thấp tầng không ước tính tiền thuê, chỉ hiện khoản trả ngân hàng.
- **Giá căn hộ và thấp tầng tách riêng**: `giaCanHo`, `giaThapTang` (trống thì `lib/gia.ts` đọc từ bảng "Thông số chi tiết" trong hồ sơ). Hiện giá qua `giaTheoLoai()`, `giaChinh()`; không hiện `pricePerM2` trần.
- **Giá trên bản đồ Hub** (thẻ, ghim, ô thông tin): dự án có `detailUrl` thì lấy từ hồ sơ qua `giaBanDo()` (tổng tiền theo loại, dòng "Tổng tiền dự kiến"). Giá trong `src/data/maps/*.json` chỉ dùng cho dự án chưa có hồ sơ.
- **Kiểm tra tự động** `lib/kiem-tra.ts`, chạy trong mỗi lần build: căn mẫu ngoài khoảng giá, dự án gợi ý sai tầm tiền, hạ tầng ghi trạng thái mâu thuẫn → dừng build. Số trong bài lệch giả định → chỉ in NHẮC.
- Phút đọc tính tự động (200 chữ/phút). Số dự án trên Hub đếm từ kho Tra cứu. Ô nhập số lẻ dùng dấu phẩy (`scripts/dau-phay.ts`).
- Không tự bịa giá, giá thuê, tiến độ, nguồn: thiếu thì "Đang cập nhật".
- **Bán hết hoặc chuyển nhượng** (24/12/2026): `laChuyenNhuong()` trong `lib/uu-dai.ts` ẩn vay 0%, chiết khấu, câu "từng đợt mở bán". Dự án ghi "Sơ cấp & Chuyển nhượng" vẫn giữ. Tình trạng có thêm `dang-giao` (Đang bàn giao).
- **Số liệu mẫu**: danh sách cần xác minh ở `so-lieu-can-xac-minh.md` (gitignored, chỉ có trên máy anh, vì repo công khai). Không gỡ nhãn khi chưa có nguồn.

## Đo lường
`Analytics.astro`: GA4 + Clarity (env → settings.analytics), chỉ chạy trên tên miền thật, không gửi khi mở ở localhost. `window.mrtTrack(name, params)`. Sự kiện: `zalo_click`, `form_submit_click`, `generate_lead`, `form_submit_fallback`, `cashflow_interact`, `price_history_interact`, `fengshui_interact`, `quiz_complete`.

## Kiểm tra trước khi đẩy
`npm run build` · dò link chết trong `dist` (mọi href/src nội bộ + neo) · quét tràn ngang 360/390/412.

## Tiến độ
- [x] Phase 1–3: khung, dữ liệu + CMS, toàn bộ trang
- [x] Phase 4: workflow deploy; còn bước của anh: bật Pages, DNS, điền hotline/Zalo/email, key Web3Forms, ảnh thật
