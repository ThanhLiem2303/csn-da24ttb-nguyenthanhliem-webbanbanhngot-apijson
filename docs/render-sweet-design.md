# Cập nhật Sweet Design trên Render

> **Tài liệu lưu trữ — luồng báo giá đã tạm dừng.** Website hiện chỉ tiếp nhận và hiển thị yêu cầu đặt bánh. Quy trình bên dưới lưu lại phương án đã thử nghiệm, chỉ áp dụng khi có quyết định riêng về việc khôi phục chức năng báo giá.

## Xác nhận dịch vụ và dữ liệu

Mở dịch vụ hiện phục vụ `goc-ngot-bakery-api.onrender.com`. Trong **Settings**, xác nhận dịch vụ dùng **Image** hay nguồn **Git**. Nếu dùng image, ghi lại đầy đủ repository, tag và digest của lần triển khai đang hoạt động. Trên máy có các tag `thanhliem2303/goc-ngot-bakery-api:latest` và `thanhliem2303/goc-ngot-bakery-api:reviews-v1`, nhưng danh sách local không xác định được tag đang chạy trên Render.

Trong **Environment**, đối chiếu máy chủ và tên database của `DATABASE_URL` với dự án PostgreSQL cần sao lưu. Giữ bí mật chuỗi kết nối và `BAKERY_ADMIN_KEY`. Xác nhận `FRONTEND_URL` là `https://goc-ngot-bakery.vercel.app` để trình duyệt được phép gọi API. Giữ nguyên các thiết lập production đang dùng, bao gồm các kết nối và cấu hình dịch vụ. Tài khoản PostgreSQL phải đọc và ghi được các bảng ứng dụng, đồng thời phải có quyền tạo và quản lý các bảng phụ trợ lúc khởi động.

Mã backend lưu tài khoản, phiên khách, đơn và mặt hàng, đánh giá và bánh đặt riêng trong các bảng PostgreSQL của schema `public`. Dữ liệu chiến dịch, người nhận, lượt đọc và cảnh báo kho cũng ở PostgreSQL. Thông báo phát sinh được tính từ các bản ghi đó và lịch sử xử lý. Phiên quản trị hiện ở bộ nhớ tiến trình và cần đăng nhập lại sau khi cập nhật. `db.json` là danh mục bánh đi kèm image. `.local-data` chỉ dành cho API phát triển.

## Sao lưu và thử khôi phục

1. Xác nhận có snapshot hoặc PITR có thể dùng trên nhà cung cấp database nếu gói dịch vụ hỗ trợ. Với Supabase, dùng kết nối trực tiếp hoặc Session pooler để chạy công cụ PostgreSQL. Dùng tài khoản đủ quyền đọc toàn bộ bảng cần sao lưu.
2. Tạo bản dump schema `public` và lưu ở thư mục riêng ngoài repository. Ví dụ PowerShell bên dưới dùng hai cấu hình kết nối libpq (`pg_service.conf`) và thông tin đăng nhập được lưu riêng. Cấu hình `bakery-restore-check` phải trỏ tới một cơ sở dữ liệu thử nghiệm mới, cách ly với production. Các lệnh này giả định schema `public` chứa các bảng ứng dụng và môi trường thử nghiệm có các extension hoặc phụ thuộc cần thiết.

   ```powershell
   $backup = Join-Path $env:USERPROFILE ("bakery-backup-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".dump")
   pg_dump --dbname="service=bakery-production" --format=custom --schema=public --file="$backup"
   if ($LASTEXITCODE -ne 0) { throw "Sao lưu thất bại" }
   $entries = pg_restore --list "$backup"
   if ($LASTEXITCODE -ne 0) { throw "Không đọc được bản sao lưu" }
   Get-FileHash -LiteralPath $backup -Algorithm SHA256
   # PostgreSQL tạo schema public mặc định trong database thử nghiệm mới.
   $restoreList = "$backup.restore-list"
   $entries | ForEach-Object { if ($_ -match ' SCHEMA - public ') { ";$_" } else { $_ } } |
     Set-Content -LiteralPath $restoreList -Encoding utf8NoBOM
   pg_restore --dbname="service=bakery-restore-check" --use-list="$restoreList" --no-owner --no-privileges --exit-on-error "$backup"
   if ($LASTEXITCODE -ne 0) { throw "Khôi phục thử thất bại" }
   ```

3. Kiểm tra số bản ghi của `users`, `orders`, `order_items`, `reviews`, `custom_requests`, các bảng thông báo và `custom_request_workflows` nếu bảng này đã tồn tại. Đối chiếu ba ID yêu cầu cũ cùng ảnh đính kèm. Kiểm tra các quyền của tài khoản ứng dụng trong bản khôi phục trước khi dùng để diễn tập. Nếu dự án còn lưu tệp trong Supabase Storage, sao lưu các tệp đó riêng. Ảnh tham khảo của Sweet Design hiện nằm trong cột JSON `custom_requests.image`.
4. Giới hạn quyền truy cập bản dump. Dữ liệu sao lưu có thể chứa email, đơn hàng, ảnh, mã băm mật khẩu và phiên. Giữ bản dump và thông tin kết nối ngoài Git, Docker Hub và build context.

## Chuẩn bị image và cập nhật dịch vụ

1. Bản thử local là `goc-ngot-bakery-api:sweet-design-v1` cho `linux/amd64`. Sau khi xác nhận chính xác repository đang dùng, gắn tag riêng vào image local. Ví dụ dưới đây chỉ dùng nếu Render xác nhận đúng repository Docker Hub này.

   ```powershell
   docker tag goc-ngot-bakery-api:sweet-design-v1 thanhliem2303/goc-ngot-bakery-api:sweet-design-v1
   docker push thanhliem2303/goc-ngot-bakery-api:sweet-design-v1
   ```

2. Ghi digest do registry trả về và giữ image của bản trước trong registry. Nếu dùng dịch vụ **Image**, chọn phiên bản mới theo tag riêng hoặc digest trên **cùng dịch vụ Render**. Thay đổi image hoặc kích hoạt deploy chỉ sau khi khôi phục thử thành công và đã đồng ý cập nhật. Nếu dịch vụ dùng **Git**, cập nhật từ commit chứa Dockerfile và mã backend đã kiểm thử trên cùng dịch vụ. Giữ hostname hiện tại để frontend Vercel tiếp tục gọi API như cũ.
3. Khi khởi động, backend tạo bảng phụ `public.custom_request_workflows` nếu chưa có và bật RLS. Ba yêu cầu cũ giữ nguyên dữ liệu gốc. Yêu cầu chưa có workflow vẫn hiện **Chưa xác định** cho đến khi quản trị viên xác nhận từng yêu cầu. Yêu cầu mới được lưu **Chờ xử lý** ngay trong giao dịch tiếp nhận.
4. Xem log khởi động và gọi `GET /shop/features`. Bản mới phải có cả `customRequestWorkflow: true` và `customRequestLegacyConfirmation: true`. Kiểm tra đăng nhập quản trị, ba yêu cầu cũ và thông báo trên frontend. Diễn tập gửi yêu cầu, báo giá, phản hồi và tiến độ trên môi trường cách ly. Nếu cần kiểm tra luồng ghi trên production, dùng tài khoản và yêu cầu thử được người quản trị chấp thuận.
5. Nếu bản mới lỗi, rollback lần triển khai về image hoặc commit đã ghi và giữ nguyên kết nối database. Rollback dịch vụ không khôi phục PostgreSQL. Chỉ khôi phục dữ liệu theo quy trình riêng sau khi đánh giá giao dịch phát sinh sau thời điểm sao lưu.
