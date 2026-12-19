# Lược đồ dữ liệu Góc Ngọt Bakery

Đối chiếu [database.js](../database.js), [server.js](../server.js) và các module dùng chung tại worktree `refactor/project-structure`, nền `4021887f7a000e990d5252507317291e6e6fef81`. Tài liệu dựa trên mã nguồn. Không có truy vấn tới PostgreSQL production trong đợt này.

## 1. Danh mục JSON và dữ liệu chạy

[db.json](../db.json) có mảng `cakes` gồm 31 sản phẩm ở phiên bản nghiên cứu. `start` đọc tệp, kiểm tra mảng và gán vào `cakes` của tiến trình. `GET /cakes` trả mảng này. ID bánh, giá niêm yết, `stock`, ảnh và metadata gợi ý có nguồn từ JSON. `order_items` ghi lại tên, giá và ảnh lúc đặt, để lịch sử đơn không phụ thuộc vào việc tên hoặc giá danh mục đổi sau này. Không thấy bằng chứng về bảng PostgreSQL sản phẩm trong mã này. [Khởi động backend](../server.js#L823)

`stock` và các helper trong [inventory.js](../src/inventory.js) phục vụ giới hạn số lượng. [createOrder](../server.js#L404) kiểm lại giới hạn theo danh mục khi đặt đơn. `admin_stock_observations` lưu các quan sát tồn kho để tạo sự kiện quản trị. Lượt bán tính từ món của đơn hoàn thành. [shopOffers.js](../src/shopOffers.js) khai báo ưu đãi và tính giá theo ngày Việt Nam, còn đơn lưu `subtotal`, `discount`, `total` và `coupon_code`. Chưa thấy bảng voucher riêng trong các truy vấn.

## 2. Bảng nghiệp vụ được sử dụng qua truy vấn

Các bảng dưới đây được xác nhận xuất hiện trong SQL. Repo hiện tại không chứa DDL hoàn chỉnh cho chúng. Cột kiểu mô tả cách dữ liệu đi qua ứng dụng, chỉ ghi kiểu SQL khi thấy khai báo hoặc ép kiểu rõ ràng. `ON CONFLICT (id)` xác nhận mã trông đợi khóa hoặc ràng buộc duy nhất tương thích trên `id`, chưa đủ để kết luận nó là PK.

| Bảng | Trường đã thấy và kiểu theo mã | Khóa và quan hệ có chứng cứ | Hàm sử dụng |
|---|---|---|---|
| `users` | `id,name,email,salt,password_hash` được xử lý như chuỗi. `created_at` là mốc thời gian | Ghi theo `ON CONFLICT (id)`. So trùng email trong nghiệp vụ. Mã dùng `id` làm danh tính khách | `loadStore`, `saveStore`, `findNotificationCustomers`; server `registerAccount`, `loginAccount` |
| `sessions` | `token_hash,user_id,role` được truyền như chuỗi. `expires_at` được ghi từ Date và so với `NOW()` | Tra/xóa theo `token_hash`, phân loại role. `user_id` nối logic tới tài khoản. PK/FK chưa xác nhận | `saveSession`, `findSession`, `deleteSession`, `cleanupExpiredSessions` |
| `orders` | `id,user_id,status,coupon_code,cancellation_reason` dạng chuỗi. `customer,status_history` truyền JSON. `total,subtotal,discount` chuẩn hóa số. `created_at,completed_at,cancelled_at` là mốc thời gian | Upsert theo `id`. Backend dùng `user_id` kiểm chủ đơn. `customer` là snapshot của người đặt | `loadStore`, `saveStore`; `createOrder`, `updateOrderStatus` |
| `order_items` | `id` dùng khi sắp xếp SQL. `order_id,cake_id,name,image_url,note` dạng định danh/chuỗi. `price,quantity` là số trong ứng dụng | Ghép `order_id` vào đơn trong `loadStore`. `cake_id` tham chiếu logic tới ID JSON. Kiểu SQL của `id` và PK/FK chưa xác minh | `loadStore`, `saveStore`, `catalogMetrics` |
| `reviews` | `id,cake_id,cake_name,order_id,user_id,author,comment` dạng chuỗi. `rating` là số nguyên 1–5, `hidden` boolean, `reply` dữ liệu JSON, `created_at` là thời gian | Upsert theo `id`. Backend xác thực đơn, chủ đơn, món, trạng thái hoàn thành và kiểm tra trùng đánh giá theo khách/bánh | `loadStore`, `saveStore`, `createReview`, `moderateReview` |
| `custom_requests` | `id,type,size,flavor,color,inscription` dạng chuỗi. `pickup_date` được SELECT với ép kiểu `::text` và trả ngày dạng ISO ngắn. `image,customer` truyền JSON. `created_at` là thời gian | Ghi theo `ON CONFLICT (id) DO NOTHING`. Snapshot khách nằm trong `customer`; SQL đã đọc không chỉ ra cột FK khách riêng | `loadStore`, `saveStore`, `createCustomCakeRequest` |

[Đọc SQL tải dữ liệu](../database.js#L267) · [Đọc SQL lưu dữ liệu](../database.js#L361)

## 3. Bảng có DDL hiện diện trong repo

Dưới đây là cấu trúc mà [prepareNotifications](../database.js#L26) yêu cầu khi tạo bảng. `IF NOT EXISTS` có nghĩa là bảng đã tồn tại trên một cơ sở dữ liệu cụ thể không được kiểm chứng đầy đủ qua lệnh này.

| Bảng | Trường và kiểu SQL theo DDL | PK, FK và vai trò |
|---|---|---|
| `notification_receipts` | `user_id text`, `event_id text`, `read_at timestamptz`, `deleted_at timestamptz` | PK ghép `(user_id,event_id)`. Trạng thái đọc/ẩn khỏi feed khách. DDL không khai báo FK cho các trường này |
| `admin_notification_receipts` | Sao chép bảng trên bằng `LIKE … INCLUDING ALL` | Receipt quản trị tách khỏi receipt khách. `handle` dùng người nhận quản trị logic `store` |
| `admin_stock_observations` | `id bigint GENERATED ALWAYS AS IDENTITY`, `product_id text`, `name text`, `stock integer`, `state text`, `created_at timestamptz` | PK `id`; `state` giới hạn `in,low,out`. Index `(product_id,id DESC)`. Quan sát trạng thái tồn kho cho thông báo admin |
| `notification_campaigns` | `id uuid`, `title text`, `message text`, `kind text`, `audience text`, `customer_id text`, `sent_at timestamptz`, `hidden_at timestamptz`, `revoked_at timestamptz` | PK `id`. Kiểm tra độ dài, loại thông báo, đối tượng và điều kiện `customer_id`. Không thấy FK khách trong DDL |
| `notification_campaign_recipients` | `campaign_id uuid`, `user_id text` | PK ghép `(campaign_id,user_id)`, FK đã thấy `campaign_id → notification_campaigns.id`, index `(user_id,campaign_id)`. Danh sách người nhận tại lúc gửi |

DDL bật RLS cho năm bảng. Định nghĩa chính sách RLS, quyền grant và schema production thực tế nằm ngoài phạm vi đã xác minh.

```mermaid
erDiagram
  NOTIFICATION_CAMPAIGNS ||--o{ NOTIFICATION_CAMPAIGN_RECIPIENTS : "FK campaign_id"
  NOTIFICATION_CAMPAIGNS {
    uuid id PK
  }
  NOTIFICATION_CAMPAIGN_RECIPIENTS {
    uuid campaign_id PK, FK
    text user_id PK
  }
```

## 4. Cách dữ liệu thay đổi

- **Phiên khách.** [registerAccount](../server.js#L189) lưu giá trị băm mật khẩu và salt. [createSession](../server.js#L151) trả Bearer cho client và lưu giá trị băm của Bearer qua `saveSession`. `findSession` kiểm tra role, thời hạn, rồi server tìm chủ phiên. Đăng xuất xóa phiên theo giá trị băm. Phiên quản trị dùng map `adminSessions` trong tiến trình, có thời hạn và thu hồi tại route đăng xuất, tách với bảng phiên khách.
- **Đơn hàng.** [loadStore](../database.js#L267) lấy snapshot trong transaction đọc. [updateStore](../server.js#L104) xếp hàng các thay đổi, rồi [saveStore](../database.js#L361) ghi trong transaction. Đơn mới chứa snapshot khách và từng món. Đổi trạng thái ghi lịch sử kèm mốc thời gian. Liên hệ `users → orders → order_items` có bằng chứng qua tham chiếu và bộ lọc trong mã ứng dụng. DDL vật lý của các FK đó chưa được kiểm tra.
- **Đọc thông báo.** Event nghiệp vụ được dựng tại [notifications.js](../notifications.js), kết hợp với `notificationReceipts`. Chiến dịch tạo snapshot người nhận trong transaction. `notificationCampaignStats` ghép receipt theo người nhận và event ID dạng `campaign:<id>`, rồi chia số receipt có `read_at` cho tổng lượt nhận.
- **Trình duyệt.** [App.jsx](../src/App.jsx#L169) duy trì giỏ và yêu thích riêng theo phạm vi khách trong localStorage, không có bảng giỏ hay yêu thích trong SQL đã đọc. Khi xác nhận đặt hàng, frontend gửi món và server tạo bản ghi đơn.

Xem [API_REFERENCE.md](API_REFERENCE.md) để đối chiếu từng route với bảng và hàm xử lý.
