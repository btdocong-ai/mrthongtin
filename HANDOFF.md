# HANDOFF (20/12/2026, chuyển từ Antigravity sang Claude Code)
**Vừa hoàn thành:**
- Tinh gọn UI: bỏ eyebrow/kicker, ghi chú bản đồ, dải CTA Zalo, dải Hỏi đáp Góc nhìn, thẻ brand/metric Tra cứu, thanh biểu đồ Quiz (`70c0b01`).
- Hub (`src/pages/hub/[khu].astro`) bỏ lưới dự án, bộ lọc loại hình, form đặt lịch khảo sát. **Anh đã chốt giữ như vậy**: Hub chỉ dẫn sang Tra cứu qua thẻ "theo số vốn", không liệt kê dự án (cả 4 khu Hà Nội và 3 Hub miền).
- Sửa 2 ảnh bìa `Https://` thành `https://` (`alumi-alluvia-city.md`, `vinhomes-ocean-park.md`), dò link hết lỗi.
- Trước đó đã lên web: Kho công cụ (`8c8acf5`), bản đồ/bento Hub (`1f7ccce`), ưu nhược điểm 199 dự án (`8304a48`).
**Kiểm tra:** `npm run build` OK (454 trang), dò link 0 lỗi.
**Đang làm dở:** Không có. Working tree sạch, khớp `origin/main`.
**3 bước tiếp theo:**
1. Rà giao diện 360/390/412 và desktop các trang vừa tinh gọn (Hub, Tra cứu, Góc nhìn, Trang chủ).
2. Chờ anh chốt yêu cầu mới (nội dung Hub, dữ liệu dự án, ảnh thật, GA4/Clarity).
3. Nhớ: mọi thay đổi `content.config.ts` phải khớp `.pages.yml`.
