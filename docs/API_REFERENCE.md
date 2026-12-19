# Tham chiếu API JSON

Đối chiếu nhánh `refactor/project-structure`, nền `4021887f7a000e990d5252507317291e6e6fef81`, theo router [handle](../server.js#L542). Đây là hợp đồng quan sát từ mã nguồn đang nghiên cứu. API của deployment khác cần được đối chiếu theo commit tương ứng.

## Quy ước

- **Khách** dùng Bearer của phiên khách, kiểm tra ở [authenticatedUser](../server.js#L125). **Admin phiên** dùng Bearer quản trị tại [requireAdminSession](../server.js#L172). **Admin tương thích** dùng Bearer quản trị nếu có, nếu thiếu Bearer dùng header `X-Admin-Key` tại [requireAdmin](../server.js#L181). Đăng nhập quản trị dùng kiểm tra header riêng.
- Body là JSON khi có. Dấu `:` trong đường dẫn dưới đây chỉ tham số. Dấu `—` là không có body. [apiRequest](../src/App.jsx#L53) gắn header và chuyển JSON lỗi thành đối tượng Error có `status`. Router có thể trả `404` cho route không khớp, `500` cho lỗi không dự kiến và JSON lỗi dạng `{error}`. JSON sai hoặc body quá giới hạn do `readJson` xử lý.
- **User** là `{id, name, email}`. **Order** là `{id, status, items, total, subtotal?, discount, couponCode?, createdAt, completedAt, cancelledAt?, cancellationReason?, statusHistory, customer}`. Phần đơn của khách bổ sung `reviewedCakeIds`, `reviewableCakeIds`. **Summary** là `{average,count,distribution}` với 5 số đếm sao. **Feed** là `{items,unreadCount,observedAt}` với mỗi event có cờ `read`.

## Công khai

| Endpoint và route | Frontend gọi | Request và response | Nguồn |
|---|---|---|---|
| [OPTIONS cho mọi đường dẫn](../server.js#L542) | Trình duyệt tự gửi preflight | Header CORS được xử lý theo origin cấu hình, `204` không body | Cấu hình host được phép trong `handle` |
| [GET /cakes](../server.js#L568) | [App · loadCakes và loadReorderCatalog](../src/App.jsx#L471) | — → `200` danh sách bánh gồm ID, tên, giá, stock, ảnh và metadata | `cakes` từ `db.json` |
| [GET /catalog/metrics](../server.js#L572) | [App · refreshSalesCounts](../src/App.jsx#L812) | — → `200 [{cakeId,salesCount}]` | `catalogMetrics` cộng dòng món từ đơn hoàn thành |
| [GET /shop/features](../server.js#L597) | [App · effect và submitDemoOrder](../src/App.jsx#L415) | — → `200 {customCakeRequests,offers,reviews}` | Cờ ở router |
| [GET /orders/capabilities](../server.js#L696) | [App · loadCustomerOrders và effect](../src/App.jsx#L345) | — → `200 {itemNotes,customerCancellation,orderWorkflow}` | Cờ ở router |
| [GET /reviews/summary](../server.js#L731) | [App · effect tải điểm](../src/App.jsx#L424) | — → `200` map cake ID → Summary | `visibleReviews`, `summarizeReviews` |
| [GET /cakes/:cakeId/reviews](../server.js#L737) | [App · loadProductReviews](../src/App.jsx#L51), dùng từ [ProductReviews](../src/features/reviews/ProductReviews.jsx#L30) | — → `200 {summary,reviews}`. `404` bánh không tồn tại. Review công khai gồm `id,author,rating,comment,createdAt,reply` | `visibleReviews`, `publicReview` |

## Tài khoản, đơn và yêu cầu khách hàng

| Endpoint và route | Frontend gọi | Quyền, request và response | Nguồn / xử lý |
|---|---|---|---|
| [POST /auth/register](../server.js#L576) | [App · submitAccountForm](../src/App.jsx#L1243) | Công khai. `{name,email,password}` → `201 {token,user}`. `400` không hợp lệ, `409` trùng email | `registerAccount`, users, sessions |
| [POST /auth/login](../server.js#L580) | [App · submitAccountForm](../src/App.jsx#L1243) | Công khai. `{email,password}` → `200 {token,user}`; `401` sai thông tin | `loginAccount`, users, sessions |
| [GET /auth/me](../server.js#L584) | [App · effect khôi phục phiên](../src/App.jsx#L513) | Khách. — → `200 {user}`, `401` phiên không hợp lệ | `authenticatedUser`, sessions, users |
| [POST /auth/logout](../server.js#L588) | [App · signOutDemoUser](../src/App.jsx#L1290) | Bearer nếu có. — → `200 {ok:true}`, có thể lặp lại | `deleteSession` theo giá trị băm |
| [POST /orders](../server.js#L700) | [App · submitDemoOrder](../src/App.jsx#L825) | Khách. `{items:[{cakeId,quantity,note?}],couponCode?}` → `201` Order; `400` dữ liệu, tồn kho hoặc voucher sai | `createOrder`, danh mục, `quoteOffers`, orders, order_items |
| [GET /orders/mine](../server.js#L710) | [App · loadCustomerOrders](../src/App.jsx#L345) | Khách. — → `200 Order[]` đã lọc theo chủ sở hữu | `orderWithReviewOptions`, orders, order_items, reviews |
| [GET /orders/mine/:id](../server.js#L721) | [App · loadCustomerOrder](../src/App.jsx#L343) | Khách. — → `200` Order của người gọi; `404` id không tồn tại hoặc không thuộc người gọi | `orderWithReviewOptions` |
| [POST /orders/:id/cancel](../server.js#L762) | [App · cancelCustomerOrder](../src/App.jsx#L708) | Khách. `{reason}` lấy mã trong `cancellationReasons` → `200` Order; `400` lý do sai, `404` sai chủ sở hữu/mã, `409` trạng thái không cho phép | `updateOrderStatus`, orders |
| [POST /orders/:id/reviews](../server.js#L745) | [App · submitCustomerReview](../src/App.jsx#L686) | Khách. `{cakeId,rating,comment}` với 1–5 sao → `201 {cakeId,review,summary}`; `400` dữ liệu sai, `403` chưa đủ điều kiện, `404` bánh/đơn thiếu, `409` đã đánh giá khác nội dung | `createReview`, orders, order_items, reviews |
| [POST /custom-cake-requests](../server.js#L686) | [App · onSubmit của CustomCakeDialog](../src/App.jsx#L2274) | Khách. `{type,size,flavor,color,pickupDate,inscription?,image?}`; ảnh `{name,type,data}` khi có → `201 {id,pickupDate}`; `400` lựa chọn/ngày/ảnh sai | `createCustomCakeRequest`, custom_requests |

Frontend có callback [loadMyCustomRequests](../src/App.jsx#L372) gọi GET cùng đường dẫn Sweet Design. Router đang đọc chỉ nhận **POST** ở đường dẫn khách và **GET** ở đường dẫn admin. UI chỉ mở luồng xem yêu cầu của khách khi API bật cờ `customRequestWorkflow`, trong khi bộ cờ ở router này không có cờ đó.

## Feed thông báo của khách và quản trị

Tất cả biến thể trong bảng dùng [NotificationCenter · sync](../src/features/notifications/NotificationCenter.jsx#L242), truyền `request` từ App. Nhánh khách kiểm tra phiên **Khách**, nhánh admin kiểm tra **Admin phiên**. [Router](../server.js#L648) dựng event từ nghiệp vụ và đối chiếu bảng receipt để tạo Feed.

| Phương thức và đường dẫn | Request và response | Xử lý |
|---|---|---|
| GET /notifications · GET /admin/notifications | — → `200` Feed | `listNotifications`. Khách nhận sự kiện tài khoản/đơn/ưu đãi/chiến dịch. Admin nhận sự kiện đơn, đánh giá, yêu cầu, tồn kho |
| POST /notifications/read-all · POST /admin/notifications/read-all | — → `200` Feed | Đánh dấu tất cả event hiện có qua `updateNotificationReceipts` |
| POST /notifications/:id · POST /admin/notifications/:id | — → `200` Feed; `404` event không hợp lệ | Đánh dấu một event đã đọc |
| DELETE /notifications/:id · DELETE /admin/notifications/:id | — → `200` Feed; `404` event không hợp lệ | Ghi `deleted_at` trong receipt của người nhận |

## Quản trị viên

| Endpoint và route | Frontend gọi | Quyền, request và response | Nguồn / xử lý |
|---|---|---|---|
| [POST /admin/auth/login](../server.js#L772) | [App · signInAdmin](../src/App.jsx#L951) | Header khóa admin. — → `200 {token,user}`; `403` nếu khóa không hợp lệ | `requireAdminKey`, adminSessions trong bộ nhớ |
| [GET /admin/auth/me](../server.js#L779) | [App · effect khôi phục phiên admin](../src/App.jsx#L541) | Admin phiên. — → `200 {user}`; `401` phiên không hợp lệ | `requireAdminSession` |
| [POST /admin/auth/logout](../server.js#L784) | [App · signOutAdmin](../src/App.jsx#L931) | Bearer nếu có. — → `200 {ok:true}` | Xóa Bearer khỏi adminSessions |
| [GET /admin/orders](../server.js#L789) | [App · signInAdmin, loadAdminOrders](../src/App.jsx#L989) | Admin tương thích. — → `200 Order[]` | orders, order_items, `orderResponse` |
| [POST /admin/orders/:id/status](../server.js#L795) | [App · updateAdminOrder](../src/App.jsx#L1006) | Admin tương thích. `{status}` → `200` Order; `400` mã trạng thái sai, `404` thiếu đơn, `409` sai bước | `updateOrderStatus`, `nextOrderStatus` |
| [POST /admin/orders/:id/complete](../server.js#L795) | [App · updateAdminOrder](../src/App.jsx#L1006), nhánh tương thích | Admin tương thích. — → `200` Order hoàn thành; `404/409` thiếu đơn hoặc sai trạng thái | `updateOrderStatus` với `legacyComplete` |
| [GET /admin/reviews](../server.js#L751) | [App · loadAdminReviews](../src/App.jsx#L381) | Admin tương thích. — → `200` mảng review quản trị gồm review công khai, `cakeId,cakeName,customerName,hidden` | `adminReview`, reviews, users |
| [POST /admin/reviews/:id/visibility](../server.js#L756) | [App · updateAdminReview](../src/App.jsx#L694) | Admin tương thích. `{hidden:boolean}` → `200 {review,summary,cakeId}`; `400/404` | `moderateReview`, reviews |
| [POST /admin/reviews/:id/reply](../server.js#L756) | [App · updateAdminReview](../src/App.jsx#L694) | Admin tương thích. `{reply:string}` → `200 {review,summary,cakeId}`; `400/404` | `moderateReview`, reviews |
| [GET /admin/custom-cake-requests](../server.js#L691) | [App · loadCustomRequests](../src/App.jsx#L369) | Admin tương thích. — → `200` danh sách yêu cầu gồm `id,type,size,flavor,color,inscription,pickupDate,image,customer,createdAt` | custom_requests |

Các endpoint sau đều yêu cầu **Admin phiên**. Frontend nối đường dẫn qua [App · requestCampaigns](../src/App.jsx#L384). Hàm xử lý frontend nằm trong [AdminNotificationCampaigns](../src/admin/notifications/AdminNotificationCampaigns.jsx#L19).

| Endpoint và route | Frontend | Request và response | Dữ liệu |
|---|---|---|---|
| [GET /admin/notification-campaigns](../server.js#L601) | Effect tải lịch sử | Query `page,kind,q,hidden` với `hidden=1` cho lịch sử đã ẩn → `200 {items,hasMore}`; `400` bộ lọc sai | `sentNotificationCampaigns`, chiến dịch, người nhận, receipts và users |
| [POST /admin/notification-campaigns](../server.js#L601) | `prepare`, `sendCampaign` | `{id,title,message,kind,audience,customerId?}`. ID UUID v4. `201 {id,sentAt,recipientCount}`; `200` lặp lại cùng ID/nội dung, có `replay:true`. `400/409/422` lần lượt dữ liệu sai, trùng ID khác nội dung, không có người nhận | `sendNotificationCampaign`, `createNotificationCampaign` |
| [GET /admin/notification-campaigns/stats](../server.js#L618) | Effect tải thống kê | — → `200 {sentCount,recipientCount,readCount,readRate}` | `notificationCampaignStats` kết hợp receipts |
| [GET /admin/notification-campaigns/recipient-count](../server.js#L623) | Effect dự kiến lượt nhận | Query `audience` và `customerId` nếu chọn một khách → `200 {recipientCount}`; `400` | `countNotificationRecipients`, users và đơn hoàn thành |
| [GET /admin/notification-campaigns/customers](../server.js#L631) | Effect tìm người nhận | Query `q` → `200 [{id,name,email}]`; dưới 2 ký tự trả mảng rỗng, query sai trả `400` | `findNotificationCustomers`, users |
| [POST /admin/notification-campaigns/:id/hide](../server.js#L638) | `applyHistoryAction` | — → `200 {ok:true}`; `404` ID sai/không có | `updateNotificationCampaign`, đặt `hidden_at` |
| [POST /admin/notification-campaigns/:id/revoke](../server.js#L638) | `applyHistoryAction` | — → `200 {ok:true}`; `404` ID sai/không có | `updateNotificationCampaign`, đặt `revoked_at` |

## Ví dụ dữ liệu minh họa

Body đơn hàng có dạng `{"items":[{"cakeId":"47","quantity":1,"note":"Mẫu minh họa"}]}`. Server tìm mã trong danh mục, kiểm số lượng và tự báo giá. Người đọc có thể đối chiếu đường đi qua [App](../src/App.jsx#L825), [createOrder](../server.js#L404) và [bảng đơn](DATABASE_SCHEMA.md). Ví dụ là mô tả hợp đồng, chưa gửi yêu cầu ghi lên production.
