# Góc Ngọt Bakery

**Đề tài cơ sở ngành:** Xây dựng ứng dụng web đơn trang bán bánh ngọt với dữ liệu động API JSON

- [Website chính thức](https://goc-ngot-bakery.vercel.app/)
- [API công khai](https://goc-ngot-bakery-api.onrender.com)
- [Danh mục bánh qua API JSON](https://goc-ngot-bakery-api.onrender.com/cakes)

## Giới thiệu và mục tiêu

Góc Ngọt Bakery là website bán bánh ngọt theo mô hình ứng dụng web đơn trang (SPA). Đề tài minh họa quy trình tìm sản phẩm, quản lý giỏ hàng, đặt bánh và theo dõi đơn, đồng thời cung cấp giao diện dành cho nhân viên quản trị cửa hàng.

Mục tiêu là tách giao diện khỏi lớp nghiệp vụ, trao đổi dữ liệu qua API JSON và lưu dữ liệu phát sinh trong PostgreSQL. Luồng đặt hàng phục vụ mục đích minh họa đồ án. Website chưa tích hợp thanh toán trực tuyến hay giao nhận thật.

## Chức năng khách hàng

- Duyệt, tìm kiếm, lọc và sắp xếp danh mục. Xem chi tiết sản phẩm, nguyên liệu và tình trạng hàng.
- Lưu sản phẩm yêu thích, quản lý giỏ hàng, áp dụng mã ưu đãi và đặt hàng.
- Đăng ký, đăng nhập, xem thông tin tài khoản và nhận thông báo.
- Xem lịch sử và hành trình đơn hàng, tra cứu mã đơn, mua lại sản phẩm và đánh giá khi đủ điều kiện.

### Sweet Match — Gợi ý bánh thông minh

Gợi ý bánh từ danh mục hiện có theo dịp sử dụng, hương vị và khẩu vị, ngân sách và số người thưởng thức. Khách có thể xem chi tiết bánh được gợi ý hoặc thêm vào giỏ.

### Sweet Design — Đặt bánh theo yêu cầu

Khách chọn loại bánh, kích thước, hương vị, màu chủ đạo và ngày nhận. Có thể thêm thông điệp và ảnh tham khảo, sau đó xem lại và gửi yêu cầu. Tiệm tiếp nhận để liên hệ trao đổi chi tiết.

**Báo giá trực tuyến đã tạm dừng.** Backend báo giá, phản hồi và cập nhật tiến độ bánh đặt riêng là mã thử nghiệm, chưa được phát hành trên Render. Các thao tác này đã được gỡ khỏi frontend hiện hành. [Hồ sơ kỹ thuật của luồng đã tạm dừng](docs/render-sweet-design.md)

### Sweet Offers — Khuyến mãi

Khách có thể xem bánh đang giảm giá, thêm bánh vào giỏ, xem và sao chép mã ưu đãi. Giao diện hiển thị trạng thái chương trình. Backend kiểm tra ưu đãi khi xử lý đơn hàng.

## Chức năng quản trị viên

- Xem tổng quan cửa hàng, quản lý và cập nhật trạng thái đơn hàng thông thường.
- Theo dõi danh mục và tình trạng hàng, kiểm duyệt và phản hồi đánh giá.
- Tiếp nhận thông báo quản trị và quản lý thông báo gửi khách hàng.
- Xem tổng số yêu cầu Bánh đặt riêng, tìm kiếm, sắp xếp và mở Sweet Design Studio để xem thiết kế, thông tin khách hàng và ảnh tham khảo.

## Công nghệ và kiến trúc

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| Frontend | React, Vite và CSS. SPA cập nhật nội dung theo trạng thái ứng dụng. |
| API | Node.js, HTTP và JSON. Máy chủ kiểm tra phiên đăng nhập, quyền truy cập và dữ liệu đầu vào. |
| Dữ liệu | PostgreSQL qua thư viện `pg`. API thử nghiệm dùng PGlite để chạy PostgreSQL nhúng tách biệt. |
| Triển khai | Frontend trên Vercel, API trên Render, PostgreSQL production trên Supabase. |

Trình duyệt tải bản frontend từ Vercel, rồi gọi API Render qua HTTPS. React nhận JSON từ API và cập nhật giao diện mà không tải lại toàn bộ trang. Ví dụ, `GET /cakes` trả danh mục, `POST /custom-cake-requests` nhận yêu cầu của khách đã đăng nhập và `GET /admin/custom-cake-requests` cung cấp danh sách cho quản trị viên. API lưu tài khoản, đơn hàng và yêu cầu trong PostgreSQL. `db.json` chứa danh mục bánh và đường dẫn ảnh.

## Cấu trúc thư mục

```text
src/                  Giao diện React, CSS và mô-đun dùng chung
public/products/      Ảnh sản phẩm
public/sweet-match/    Tài nguyên giao diện Sweet Match
scripts/              Trình chạy và schema API thử nghiệm
docs/                 Tài liệu kỹ thuật
db.json               Dữ liệu danh mục bánh
server.js             Điểm khởi động và định tuyến API
database.js           Kết nối và truy vấn PostgreSQL
notifications.js      Logic tạo thông báo
Dockerfile            Đóng gói backend
```

## Cài đặt và chạy trên localhost

Cần Node.js 24 và npm. Tại thư mục dự án, chạy:

```powershell
npm.cmd ci
```

### Dùng API local với dữ liệu thử nghiệm riêng

Nhánh `main` chứa frontend chính thức và giữ phiên bản backend tương thích với API production. Trên nhánh này, chạy `npm.cmd run dev` để mở frontend. Để dùng API Render, cấu hình URL theo mục bên dưới. Nếu chạy backend của `main` trên máy bằng `node server.js`, hãy cung cấp qua môi trường một `DATABASE_URL` trỏ tới PostgreSQL thử nghiệm đã có schema tương thích, cùng khóa quản trị riêng cho lần chạy đó.

API nhúng PGlite và schema thử nghiệm nằm trên nhánh `archive/sweet-design-workflow`. Các bước sau áp dụng trên nhánh đó. Sau khi đổi nhánh, chạy lại `npm.cmd ci` trước khi khởi động API.

1. Mở Terminal thứ nhất và chạy `npm.cmd run dev:api`. API local chạy ở cổng `3000`, lưu dữ liệu trong `.local-data/bakery-postgres/` và giữ dữ liệu khi khởi động lại.
2. Trong `.env.development.local`, đặt `VITE_API_URL=http://localhost:3000`. Có thể bỏ tệp này nếu dùng cổng local mặc định.
3. Mở Terminal thứ hai, chạy `npm.cmd run dev` rồi truy cập [localhost:5173](http://localhost:5173).
4. Đăng ký tài khoản thử trên API local. Để đăng nhập quản trị, dùng khóa local được tạo trong `.env.api.local`. Biến `BAKERY_DEV_ADMIN_KEY` đặt trong Terminal được ưu tiên hơn tệp. Khóa cần 16–128 ký tự ASCII in được, không có khoảng trắng. Khởi động lại API sau khi đổi khóa.

### Dùng frontend local với API production

Đặt `VITE_API_URL=https://goc-ngot-bakery-api.onrender.com` trong `.env.development.local`, khởi động lại Vite và đăng nhập bằng tài khoản của môi trường đã chọn. Hai môi trường lưu dữ liệu riêng. Khi trỏ tới Render, thao tác gửi đơn hoặc gửi yêu cầu có thể ghi dữ liệu thật. Dùng API local để kiểm thử thao tác ghi.

### Cấu hình môi trường

| Biến | Nơi cấu hình | Giá trị minh họa |
| --- | --- | --- |
| `VITE_API_URL` | `.env.development.local`, `.env.production` hoặc môi trường build Vercel | `http://localhost:3000` hoặc URL API Render |
| `BAKERY_DEV_ADMIN_KEY` | `.env.api.local` hoặc Terminal chạy API local | `<KHOA_QUAN_TRI_LOCAL>` |
| `DATABASE_URL` | Môi trường máy chủ Render | `postgresql://USER:PASSWORD@HOST:5432/DATABASE` |
| `BAKERY_ADMIN_KEY` | Môi trường máy chủ Render | `<KHOA_QUAN_TRI_PRODUCTION>` |
| `FRONTEND_URL` | Môi trường máy chủ Render | `https://goc-ngot-bakery.vercel.app` |

Frontend production mặc định gọi URL Render nếu chưa đặt `VITE_API_URL`. Các biến có tiền tố `VITE_` có thể xuất hiện trong bản build trình duyệt. Lưu khóa, chuỗi kết nối thật và bản sao lưu bên ngoài Git, ngoài ngữ cảnh build Docker và ngoài thư mục tài nguyên công khai.

## Kiểm tra dự án

```powershell
npm.cmd run lint
npm.cmd run build
```

Vite ghi kết quả build vào `dist/`. Thư mục này được Git bỏ qua.
