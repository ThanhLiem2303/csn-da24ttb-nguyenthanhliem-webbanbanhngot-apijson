# Góc Ngọt Bakery

**Đề tài cơ sở ngành:** Xây dựng ứng dụng web đơn trang bán bánh ngọt với dữ liệu động API JSON

- **Sinh viên thực hiện** — Nguyễn Thanh Liêm
- **Giảng viên hướng dẫn** — ThS. Phạm Thị Trúc Mai
- **Trạng thái** — Hoàn thành đồ án ngày **27/12/2026**

- [Website chính thức](https://goc-ngot-bakery.vercel.app/)
- [API công khai](https://goc-ngot-bakery-api.onrender.com)
- [Danh mục bánh qua API JSON](https://goc-ngot-bakery-api.onrender.com/cakes)

## Giới thiệu và mục tiêu

Góc Ngọt Bakery là website bán bánh ngọt theo mô hình ứng dụng web đơn trang (SPA). Đề tài minh họa quy trình tìm sản phẩm, quản lý giỏ hàng, đặt bánh và theo dõi đơn, đồng thời cung cấp giao diện dành cho nhân viên quản trị cửa hàng.

Mục tiêu là tách giao diện khỏi lớp nghiệp vụ, trao đổi dữ liệu qua API JSON và lưu dữ liệu phát sinh trong PostgreSQL. Luồng đặt hàng phục vụ mục đích minh họa đồ án. Website chưa tích hợp thanh toán trực tuyến hay giao nhận thật.

## Chức năng khách hàng

- Duyệt 31 sản phẩm và khu vực sản phẩm nổi bật. Tìm kiếm, lọc theo danh mục, giá, tình trạng hàng và khuyến mãi, sắp xếp và chuyển trang.
- Xem mô tả chi tiết, thành phần, các bước làm bánh, tình trạng hàng và đánh giá. Thành phần và cách làm được trình bày dưới dạng minh họa cho đồ án. Thông tin dị ứng chưa được xác minh.
- Đăng ký, đăng nhập, đăng xuất và xem thông tin tài khoản. Giỏ hàng và danh sách yêu thích được lưu riêng trên trình duyệt theo tài khoản hoặc phiên khách vãng lai.
- Điều chỉnh số lượng và ghi chú cho món trong giỏ, áp dụng mã ưu đãi, xem trước và xác nhận đặt hàng.
- Xem lịch sử và tiến trình đơn, tra cứu mã đơn, hủy đơn hoặc mua lại khi đủ điều kiện. Khách có thể đánh giá sản phẩm đã mua sau khi đơn hoàn thành.
- Xem thông báo trong Trung tâm thông báo và đánh dấu thông báo đã đọc.

### Sweet Match — Gợi ý bánh thông minh

Gợi ý bánh từ danh mục hiện có theo dịp sử dụng, hương vị và khẩu vị, ngân sách và số người thưởng thức. Khách có thể xem chi tiết bánh được gợi ý hoặc thêm vào giỏ.

### Sweet Design — Đặt bánh theo yêu cầu

Khách chọn loại bánh, kích thước, hương vị, màu chủ đạo và ngày nhận. Có thể thêm thông điệp và ảnh tham khảo, sau đó xem lại và gửi yêu cầu. Tiệm tiếp nhận để liên hệ trao đổi chi tiết.

**Báo giá trực tuyến đã tạm dừng.** Backend báo giá, phản hồi và cập nhật tiến độ bánh đặt riêng là mã thử nghiệm, chưa được phát hành trên Render. Các thao tác này đã được gỡ khỏi frontend hiện hành. [Hồ sơ kỹ thuật của luồng đã tạm dừng](docs/render-sweet-design.md)

### Sweet Offers — Khuyến mãi

Khách có thể xem bánh đang giảm giá, thêm bánh vào giỏ, xem và sao chép mã ưu đãi. Giao diện hiển thị trạng thái chương trình. Backend kiểm tra ưu đãi khi xử lý đơn hàng.

## Chức năng quản trị viên

Giao diện quản trị mở trong SPA và yêu cầu phiên quản trị hợp lệ. Sáu mục chính gồm:

| Mục | Chức năng |
| --- | --- |
| Tổng quan | Chọn kỳ 7 hoặc 30 ngày, xem doanh thu ghi nhận, tổng đơn trong kỳ, đơn chờ xác nhận và tổng sản phẩm. Dashboard hiển thị biểu đồ doanh thu, cơ cấu trạng thái đơn, đơn gần đây, bánh bán chạy và tổng quan tồn kho. Doanh thu được tính từ các đơn đã hoàn thành. |
| Đơn hàng | Tìm kiếm, lọc, xem chi tiết và cập nhật trạng thái theo các bước nghiệp vụ mà API cho phép. |
| Danh mục bánh | Tìm kiếm, lọc, phân trang và theo dõi giá, tình trạng hàng, tồn kho hiển thị và lượt bán. |
| Đánh giá | Xem, lọc, ẩn hoặc hiển thị đánh giá và phản hồi khách hàng. |
| Bánh đặt riêng | Xem tổng số yêu cầu, tìm kiếm, sắp xếp, sao chép mã và mở Sweet Design Studio để xem thông tin bánh, khách hàng và ảnh tham khảo. |
| Thông báo | Tiếp nhận thông báo quản trị, chọn đối tượng nhận, soạn và xem trước chiến dịch trước khi gửi, theo dõi lịch sử và tỷ lệ đã đọc. |

## Công nghệ và kiến trúc

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| Frontend | React 19, Vite 8, JavaScript và CSS. SPA cập nhật nội dung theo trạng thái ứng dụng. |
| API | Node.js 24 với mô-đun HTTP và dữ liệu trao đổi dạng JSON. Máy chủ kiểm tra phiên đăng nhập, quyền truy cập và dữ liệu đầu vào. |
| Dữ liệu | Danh mục lấy từ `db.json` qua API. PostgreSQL lưu dữ liệu nghiệp vụ và được truy cập qua thư viện `pg`. |
| Triển khai | Vercel phục vụ bản build frontend. Render chạy backend đóng gói bằng Docker. Supabase cung cấp PostgreSQL production. GitHub lưu mã nguồn. |

Trình duyệt tải bản frontend từ Vercel, rồi gọi API Render qua HTTPS. React nhận JSON từ API và cập nhật giao diện mà không tải lại toàn bộ trang. Ví dụ, `GET /cakes` trả danh mục, `POST /custom-cake-requests` nhận yêu cầu của khách đã đăng nhập và `GET /admin/custom-cake-requests` cung cấp danh sách cho quản trị viên. API lưu tài khoản, đơn hàng và yêu cầu trong PostgreSQL. `db.json` chứa danh mục bánh và đường dẫn ảnh.

## Cấu trúc thư mục

```text
src/App.jsx           Điều phối giao diện SPA, trạng thái và các lời gọi API
src/components/       Thành phần giao diện dùng chung
src/features/         Danh mục, đơn hàng, đánh giá và các chức năng khách hàng
src/admin/            Bố cục và các màn hình quản trị
src/styles/           CSS chung của ứng dụng
public/               Ảnh banner, ảnh sản phẩm và tài nguyên tĩnh
docs/                 Tài liệu đọc mã nguồn, API và dữ liệu
db.json               Dữ liệu danh mục bánh
server.js             Điểm khởi động và định tuyến API
database.js           Kết nối và truy vấn PostgreSQL
notifications.js      Logic tạo thông báo
Dockerfile            Đóng gói backend
```

## Cài đặt và chạy trên localhost

Cần Node.js 24 và npm. Sau khi clone repository và mở thư mục dự án trên nhánh `main`, chạy:

```powershell
npm.cmd ci
npm.cmd run dev
```

Vite phục vụ frontend tại [127.0.0.1:5173](http://127.0.0.1:5173/) và giữ cố định cổng này. Trên hệ điều hành khác có thể dùng `npm` thay cho `npm.cmd`. Chọn một trong hai môi trường API dưới đây.

### Dùng API local với dữ liệu thử nghiệm riêng

1. Chuẩn bị PostgreSQL thử nghiệm với schema tương thích. Xem [tài liệu cơ sở dữ liệu](docs/DATABASE_SCHEMA.md) để đối chiếu các bảng và quan hệ.
2. Trong môi trường tiến trình backend, đặt `DATABASE_URL` trỏ tới PostgreSQL thử nghiệm và thiết lập `BAKERY_ADMIN_KEY` riêng cho local. Chạy `node server.js` từ thư mục dự án. Cổng mặc định của backend là `3000`.
3. Đặt `VITE_API_URL=http://127.0.0.1:3000` trong `.env.development.local` rồi khởi động lại frontend.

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
| `DATABASE_URL` | Môi trường tiến trình backend local hoặc Render | Thiết lập riêng cho từng môi trường |
| `BAKERY_ADMIN_KEY` | Môi trường tiến trình backend local hoặc Render | Thiết lập riêng cho từng môi trường |
| `FRONTEND_URL` | Môi trường máy chủ Render | `https://goc-ngot-bakery.vercel.app` |

Frontend production mặc định gọi URL Render nếu chưa đặt `VITE_API_URL`. Các biến có tiền tố `VITE_` có thể xuất hiện trong bản build trình duyệt. Lưu khóa, chuỗi kết nối thật và bản sao lưu bên ngoài Git, ngoài ngữ cảnh build Docker và ngoài thư mục tài nguyên công khai.

## Kiểm tra dự án

```powershell
npm.cmd run lint
npm.cmd run build
```

Vite ghi kết quả build vào `dist/`. Thư mục này được Git bỏ qua.

## Tài liệu phục vụ bảo vệ đồ án

- [Cấu trúc mã nguồn](docs/PROJECT_STRUCTURE.md)
- [Bản đồ chức năng](docs/FEATURE_MAP.md)
- [Tham chiếu API](docs/API_REFERENCE.md)
- [Cấu trúc cơ sở dữ liệu](docs/DATABASE_SCHEMA.md)
