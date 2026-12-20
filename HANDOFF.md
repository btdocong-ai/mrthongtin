# HANDOFF
**Vừa hoàn thành:**
- Tối ưu thứ tự font tránh tải thừa `latin-ext`, preload font 600 tiếng Việt (`91c9c70`).
- Khôi phục font chữ ký gốc Caveat 600 nội bộ (`d2b1b37`).
- Tinh gọn Hub, đồng bộ màu trang chủ, sửa pill "Tôi gợi ý", tự lưu font nội bộ (`0b4dde1`).
**File đã sửa gần nhất:**
- `src/layouts/BaseLayout.astro`, `src/styles/fonts.css`, `public/fonts/*`
- `src/pages/index.astro`, `src/pages/hub/[khu].astro`, `src/styles/pages.css`, `src/styles/global.css`
- `src/components/chung/LeadForm.astro`, `src/components/cong-cu/CashFlowQuick.astro`
**Đang làm dở:** Không có; working tree sạch, đã đồng bộ `origin/main`.
**3 bước tiếp theo:**
1. Kiểm tra hiển thị font tiếng Việt & chữ ký Caveat 600 trên desktop và mobile.
2. Kiểm tra tab Network đảm bảo không tải thừa `latin-ext` và preload hoạt động đúng.
3. Chốt yêu cầu tiếp theo cho nội dung Hub hoặc cập nhật dữ liệu dự án.
