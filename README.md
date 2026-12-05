# Góc Ngọt Bakery

Ứng dụng web đơn trang bán bánh ngọt, xây dựng bằng React và Vite. API Node.js cục bộ đọc danh sách bánh từ `db.json`; danh sách bánh yêu thích được lưu trong trình duyệt.

## Chạy ứng dụng trên máy

Cần cài Node.js. Mở Terminal tại thư mục dự án và chạy:

```powershell
npm.cmd install
```

Mở **Terminal thứ nhất** để chạy API:

```powershell
node server.js
```

Giữ Terminal này mở. API cung cấp danh sách bánh tại `http://127.0.0.1:3000/cakes`. Khi khởi động, máy chủ in **khóa quản trị demo** vào Terminal; nhân viên cần sao chép khóa này để xác nhận đơn hoàn tất. Khóa tự tạo sẽ thay đổi mỗi lần khởi động lại máy chủ. Có thể đặt `BAKERY_ADMIN_KEY` trong môi trường để dùng khóa cố định cho máy cá nhân.

Nếu cổng 3000 còn chạy JSON Server cũ, hãy dừng tiến trình đó trước khi chạy API mới.

Mở **Terminal thứ hai** để chạy giao diện:

```powershell
npm.cmd run dev
```

Mở URL Vite hiển thị trong Terminal (thường là `http://localhost:5173`). Nếu cổng này bận, Vite có thể dùng cổng kế tiếp.

## Luồng đơn hàng demo

1. Khách đăng ký/đăng nhập; thông tin tài khoản và kiểm tra mật khẩu được xử lý ở API cục bộ. Tài khoản demo cũ chỉ lưu trong trình duyệt không được chuyển sang máy chủ, nên cần đăng ký lại.
2. Khách thêm bánh vào giỏ, mở xem trước và chọn **Tạo đơn hàng demo**. Máy chủ gắn đơn với tài khoản đang đăng nhập, lấy tên/giá sản phẩm từ dữ liệu máy chủ và lưu đơn ở trạng thái chờ xác nhận.
3. Nhân viên mở **Tài khoản → Nhân viên: quản lý đơn demo**, nhập khóa quản trị trong Terminal API, tải danh sách đơn và chọn **Xác nhận hoàn tất** sau khi xử lý đơn.

## Phạm vi đề tài

Đề tài tập trung xây dựng website bán bánh ngọt dạng SPA bằng React, sử dụng API Node.js cục bộ và dữ liệu sản phẩm mẫu. Phạm vi cốt lõi gồm:

- Hiển thị danh sách bánh lấy từ API.
- Tìm kiếm, lọc danh mục, sắp xếp và phân trang sản phẩm.
- Xem chi tiết bánh, nguyên liệu và tình trạng hàng.
- Thêm bánh vào giỏ, thay đổi số lượng, xóa sản phẩm và xem trước đơn hàng theo từng món cùng tổng tiền tạm tính.

Đặt đơn được mô phỏng để minh họa kiểm tra điều kiện ở máy chủ. Không có thanh toán/giao nhận thật.

### Giới hạn của sản phẩm

- API Node.js chỉ phục vụ demo cục bộ; không dùng như backend production và không công khai ra Internet.
- Đơn hàng demo không thu tiền, không xác minh danh tính thực và trạng thái hoàn tất do nhân viên demo thao tác; đây không phải bằng chứng giao dịch thương mại thật.
- Tài khoản/đơn hàng demo được lưu trong `server-data.json` (tệp này được bỏ qua bởi Git). Danh sách yêu thích được lưu trong trình duyệt. Phiên đăng nhập được giữ trong bộ nhớ máy chủ và hết hạn sau 12 giờ.
- Khóa quản trị ngẫu nhiên chỉ được hiển thị trong Terminal API và thay đổi mỗi lần khởi động nếu không cấu hình `BAKERY_ADMIN_KEY`.
- Chỉ dùng dữ liệu mẫu trên máy cá nhân; không dùng mật khẩu thật hoặc thông tin nhạy cảm.

## Chức năng

- Tải danh sách bánh từ API Node.js; có trạng thái tải, thông báo lỗi và nút thử tải lại.
- Ảnh sản phẩm được đặt trong `public/products/`; trường `imageUrl` trong `db.json` trỏ đến đường dẫn ảnh tương ứng.
- Tìm theo tên/mô tả, lọc danh mục, sắp xếp giá và phân trang.
- Sắp xếp theo giá và lượt bán; lượt bán được tính theo tổng số lượng trong các đơn đã xác nhận hoàn tất.
- Xem thông tin/nguyên liệu bánh và tình trạng tồn kho.
- Thêm bánh vào giỏ, tăng giảm số lượng và xóa sản phẩm.
- Lưu giỏ hàng trong trình duyệt để không mất khi tải lại trang; xem trước các sản phẩm và tổng tiền.
- Nhấn trái tim để thêm/bỏ sản phẩm yêu thích; danh sách yêu thích được lưu trên trình duyệt và có thể lọc riêng.
- Đăng ký/đăng nhập demo do máy chủ xác thực; tạo đơn demo và xác nhận hoàn tất với khóa nhân viên.
- Giao diện tương thích với màn hình máy tính và điện thoại.

## Kiểm tra dự án

```powershell
npm.cmd run lint
npm.cmd run build
```
