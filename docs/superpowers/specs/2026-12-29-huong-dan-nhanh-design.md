# Hướng dẫn nhanh theo loại tài khoản — bản thiết kế ngắn

Đã được người dùng duyệt ngày 2026-12-29.

**Mục đích:** người mới tự dùng được trang quản trị mà không cần ai chỉ: thấy menu của mình có gì, và biết cách tạo, quản lý từng loại nội dung.

**Hai lớp**
1. *Giới thiệu chung*: tự hiện ở lần đăng nhập đầu, đi qua menu đúng với loại tài khoản (Super Admin, Quản trị viên, Tài khoản Khoa, Cộng tác viên).
2. *Hướng dẫn theo trang*: tự hiện ở lần đầu vào trang; xem lại bằng nút "?" trên thanh đầu trang hoặc menu tài khoản.

**Trang có hướng dẫn chi tiết:** Bài viết (làm trước), Album ảnh, Khoa / Bộ môn, Chương trình đào tạo, Giảng viên, Tư vấn tuyển sinh, Menu điều hướng, Thành viên. Trang Giao diện giữ hướng dẫn sẵn có.

**Quy tắc**
- Chỉ chỉ và giải thích: không tự bấm, không tạo dữ liệu; phần đang được làm sáng không bấm được.
- Bước trỏ tới thứ tài khoản không thấy (bị tắt quyền) thì tự bỏ qua, số bước hiển thị vẫn đúng.
- Bỏ qua được bất cứ lúc nào (nút ×, Esc, bấm ra ngoài). Đã mở một lần là tính đã xem.
- Mỗi lần vào trang chỉ tự hiện tối đa một hướng dẫn. Không tự hiện khi đang có hộp thoại mở.
- "Đã xem" lưu ở localStorage theo id tài khoản; đổi máy thì hiện lại một lần.
- Điện thoại: tự mở menu khi bước trỏ vào menu, tự đóng khi qua bước khác.
- Màu theo giao diện, có chế độ tối; tôn trọng cài đặt giảm chuyển động.

**Không làm:** lưu "đã xem" trên máy chủ, thống kê ai đã xem, trình sửa nội dung hướng dẫn, trang công khai.

**Cách làm đã cân nhắc**
- **driver.js** (chọn): MIT, không kéo theo thư viện phụ.
- react-joyride: MIT nhưng nặng hơn, kéo theo 10 thư viện phụ.
- intro.js, shepherd.js: giấy phép AGPL-3.0, không hợp.
