# HANDOFF (21/12/2026)
**Vừa hoàn thành (đã lên web):**
- Cụm Phong thủy và xây dựng đủ 8 công cụ: thêm Bố trí bếp – bàn thờ, Phối màu & cầu thang, viết lại Dự toán sửa nhà nối sang Tính dòng tiền (`930a9d0`).
- Đánh số phiên bản cho 28 công cụ theo quy tắc anh chốt, Lịch sử giá giữ 2.1.0 (`675144d`).
- Kho công cụ: mỗi công cụ một icon nét mảnh riêng + dòng mô tả phụ; bỏ "So sánh trả gốc đều và trả đều"; Tính dòng tiền bỏ nhãn Bản 3.0, làm lại thanh Loại hình trên mobile (`b025650`).
**File đã sửa gần nhất:** `src/pages/kho-cong-cu/index.astro`, `src/data/kho-cong-cu.json`, `src/components/cong-cu/CashFlowWidget.astro`, `src/pages/kho-cong-cu/tinh-dong-tien.astro`, `src/data/phien-ban-cong-cu.json`.
**Kiểm tra:** `npm run build` OK (454 trang), dò link 0 lỗi, không tràn ngang ở 360px.
**Đang làm dở:** Không có. Working tree khớp `origin/main`.
**3 bước tiếp theo:**
1. Rà trên điện thoại thật: thanh Loại hình mới và Kho công cụ (icon, mô tả phụ, nút Zalo che chữ dòng cuối).
2. Làm 2 công cụ "Sắp có": Khả năng vay theo thu nhập, Chi phí mua nhà ngoài giá bán.
3. Nâng cấp công cụ nào thì thêm 1 dòng vào `src/data/phien-ban-cong-cu.json`, không sửa tay số bản.
