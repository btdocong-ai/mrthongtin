# HANDOFF (checkpoint 20/12/2026, chuyển từ Antigravity sang Claude Code)
**Vừa hoàn thành:**
- Tinh gọn UI (đã làm ở Antigravity, chưa commit trước checkpoint này): bỏ eyebrow/kicker, ghi chú bản đồ, dải CTA Zalo, dải Hỏi đáp Góc nhìn, thẻ brand/metric Tra cứu, thanh biểu đồ Quiz.
- Hub (`src/pages/hub/[khu].astro`) bỏ luôn lưới dự án, bộ lọc loại hình và form đặt lịch khảo sát (~135 dòng).
- Trước đó đã lên web: Kho công cụ (`8c8acf5`), bản đồ/bento Hub (`1f7ccce`), ưu nhược điểm 199 dự án (`8304a48`).
**File sửa:** `HomeQuiz.astro`, `RegionalInfraMap.astro`, `index.astro`, `hub/[khu].astro`, `tra-cuu-du-an/index.astro`, `goc-nhin/index.astro`, `goc-nhin/chuyen-de/[slug].astro`, `HANDOFF.md`.
**Kiểm tra:** `npm run build` OK (454 trang). Dò link: 2 lỗi có sẵn từ trước (xem dưới).
**Đang làm dở:** Không có.
**Lưu ý:** (1) Hub (cả 4 khu Hà Nội và 3 Hub miền) hiện không còn liệt kê dự án, chỉ dẫn sang Tra cứu qua thẻ "theo số vốn"; khối "theo tỉnh thành" của Hub miền cũng đã mất. (2) `alumi-alluvia-city.md:71` và `vinhomes-ocean-park.md:60` có `Https://` viết hoa, đổi thành `https://`.
**3 bước tiếp theo:**
1. Anh quyết định có đưa lưới dự án (ít nhất cho 3 Hub miền) trở lại Hub không.
2. Sửa 2 link `Https://` rồi chạy lại dò link.
3. Rà giao diện 360/390/412 và desktop các trang vừa tinh gọn.
