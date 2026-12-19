# Cấu trúc dự án Góc Ngọt Bakery

**Đề tài** Xây dựng ứng dụng web đơn trang bán bánh ngọt với dữ liệu động API JSON.

Website minh họa luồng khám phá và mua bánh, quản lý đơn của khách và vận hành cửa hàng. Tài liệu đối chiếu worktree `refactor/project-structure` sau đợt 4, trên commit nền `4021887f7a000e990d5252507317291e6e6fef81`. Cấu trúc này đang ở worktree, chưa tích hợp vào nhánh chính.

## Cây thư mục

```text
/
├── index.html
├── src/
│   ├── components/
│   │   ├── About/
│   │   ├── AnnouncementBar/
│   │   ├── CatalogSidebar/
│   │   ├── Footer/
│   │   └── shop-actions/
│   ├── features/
│   │   ├── catalog/
│   │   ├── notifications/
│   │   ├── orders/
│   │   ├── reviews/
│   │   ├── sweet-design/
│   │   └── sweet-match/
│   ├── admin/
│   │   ├── catalog/
│   │   ├── layout/
│   │   ├── notifications/
│   │   ├── orders/
│   │   ├── overview/
│   │   ├── reviews/
│   │   └── styles/
│   ├── styles/
│   ├── App.jsx
│   ├── main.jsx
│   └── 6 module dùng chung với backend
├── public/
│   ├── banners/
│   ├── products/
│   └── sweet-match/
├── docs/
├── server.js
├── database.js
├── notifications.js
├── db.json
├── Dockerfile
└── vite.config.js
```

## Từ trình duyệt đến dữ liệu

[index.html](../index.html) cung cấp nút gốc `#root` và nạp [main.jsx](../src/main.jsx). Entry dùng React `createRoot`, nạp CSS gốc rồi render [App.jsx](../src/App.jsx). App điều phối chế độ xem, dữ liệu, phiên đăng nhập và hộp thoại bằng state trong cùng tài liệu HTML.

App lấy dữ liệu qua các endpoint JSON. [server.js](../server.js) nạp danh mục từ [db.json](../db.json), kiểm tra xác thực và xử lý nghiệp vụ. [database.js](../database.js) thực thi truy vấn PostgreSQL. [notifications.js](../notifications.js) chuyển trạng thái nghiệp vụ thành các sự kiện thông báo. Giỏ hàng và yêu thích là dữ liệu localStorage theo phạm vi tài khoản. Đơn hàng và dữ liệu nghiệp vụ được lưu qua API.

## Vai trò của đủ 43 tệp trong src

| Tệp | Vai trò |
|---|---|
| [App.jsx](../src/App.jsx) | Điều phối SPA, API, phiên, danh mục, giỏ và điều hướng Modal. |
| [main.jsx](../src/main.jsx) | Entry React và CSS gốc. |
| [inventory.js](../src/inventory.js) | Chuẩn hóa tồn kho, ngưỡng sắp hết và giới hạn số lượng trong giỏ. |
| [notificationCampaign.js](../src/notificationCampaign.js) | Loại, đối tượng nhận và giới hạn chiến dịch thông báo. |
| [orderFlow.js](../src/orderFlow.js) | Trạng thái, chuyển bước, lịch sử và lý do hủy đơn. |
| [retiredCakes.js](../src/retiredCakes.js) | Nhận diện mã bánh ngừng bán và xử lý tham chiếu lịch sử. |
| [reviewData.js](../src/reviewData.js) | Tổng hợp sao, định dạng điểm và giới hạn nội dung. |
| [shopOffers.js](../src/shopOffers.js) | Danh sách ưu đãi, ngày Việt Nam, báo giá giỏ và tùy chọn bánh đặt riêng. |
| [styles/App.css](../src/styles/App.css) | CSS chung, sản phẩm, giỏ, tài khoản và các kiểu bố cục thuộc App. |
| [styles/index.css](../src/styles/index.css) | CSS nền, font, biến và các thiết lập trình bày gốc. |
| [components/About/AboutDialog.jsx](../src/components/About/AboutDialog.jsx) | Modal giới thiệu và lối đi tới danh mục hoặc Sweet Match. |
| [components/About/AboutDialog.css](../src/components/About/AboutDialog.css) | Trình bày Modal giới thiệu. |
| [components/AnnouncementBar/AnnouncementBar.jsx](../src/components/AnnouncementBar/AnnouncementBar.jsx) | Thanh thông báo, chuyển nội dung và điều khiển bằng bàn phím. |
| [components/AnnouncementBar/AnnouncementBar.css](../src/components/AnnouncementBar/AnnouncementBar.css) | Kiểu chữ, bố cục và chuyển động thanh thông báo. |
| [components/CatalogSidebar/CatalogSidebar.jsx](../src/components/CatalogSidebar/CatalogSidebar.jsx) | Bộ lọc nháp theo danh mục, giá, tồn kho và cách sắp xếp. |
| [components/Footer/StoreFooter.jsx](../src/components/Footer/StoreFooter.jsx) | Footer, liên hệ, mạng xã hội và họa tiết. |
| [components/Footer/StoreFooter.css](../src/components/Footer/StoreFooter.css) | Kiểu hiển thị Footer và font trang trí. |
| [components/Footer/storeContact.js](../src/components/Footer/storeContact.js) | Giá trị liên hệ dùng chung giữa Footer và hỗ trợ đơn hàng. |
| [components/shop-actions/ShopActions.jsx](../src/components/shop-actions/ShopActions.jsx) | ShopDialog dùng chung, Sweet Design và Sweet Offers. |
| [components/shop-actions/SweetDesign.css](../src/components/shop-actions/SweetDesign.css) | Form và Modal đặt bánh riêng. |
| [components/shop-actions/SweetOffers.css](../src/components/shop-actions/SweetOffers.css) | Thẻ ưu đãi, voucher và Modal khuyến mãi. |
| [features/catalog/CakeSearch.jsx](../src/features/catalog/CakeSearch.jsx) | Modal tìm kiếm, gợi ý và áp dụng từ khóa. |
| [features/catalog/ProductDetails.jsx](../src/features/catalog/ProductDetails.jsx) | Modal sản phẩm, số lượng, ghi chú và các tab chi tiết. |
| [features/notifications/NotificationCenter.jsx](../src/features/notifications/NotificationCenter.jsx) | Chuông, danh sách, cập nhật đã đọc và định tuyến khi chọn thông báo của hai nhóm người dùng. |
| [features/notifications/NotificationCenter.css](../src/features/notifications/NotificationCenter.css) | Kiểu hiển thị chung cho thông báo. |
| [features/orders/CustomerOrders.jsx](../src/features/orders/CustomerOrders.jsx) | Menu tài khoản, lịch sử, timeline, tra cứu và hủy đơn. |
| [features/orders/CustomerOrders.css](../src/features/orders/CustomerOrders.css) | Trình bày các màn hình đơn hàng khách. |
| [features/orders/OrderReorder.jsx](../src/features/orders/OrderReorder.jsx) | Tải danh mục mới, chọn món từ đơn cũ và đưa vào giỏ. |
| [features/reviews/ProductReviews.jsx](../src/features/reviews/ProductReviews.jsx) | Sao, danh sách đánh giá và form gửi đánh giá. |
| [features/reviews/Reviews.css](../src/features/reviews/Reviews.css) | CSS đánh giá cho cả khách và quản trị. |
| [features/sweet-design/CustomRequestManagement.jsx](../src/features/sweet-design/CustomRequestManagement.jsx) | Danh sách, tìm kiếm và Studio xem yêu cầu. |
| [features/sweet-design/CustomRequestManagement.css](../src/features/sweet-design/CustomRequestManagement.css) | Danh sách và chi tiết yêu cầu đặt riêng. |
| [features/sweet-match/SweetMatch.jsx](../src/features/sweet-match/SweetMatch.jsx) | Nút mở và hành trình bốn bước gợi ý. |
| [features/sweet-match/SweetMatch.css](../src/features/sweet-match/SweetMatch.css) | Giao diện hành trình và ảnh chào. |
| [features/sweet-match/sweetMatch.js](../src/features/sweet-match/sweetMatch.js) | Chấm điểm, xếp hạng và chọn bánh từ danh mục. |
| [admin/layout/AdminStore.jsx](../src/admin/layout/AdminStore.jsx) | Khung quản trị, sáu mục điều hướng và bộ lọc dùng qua nhiều màn. |
| [admin/styles/AdminPremium.css](../src/admin/styles/AdminPremium.css) | Thiết kế Premium Compact, responsive và khóa cuộn. |
| [admin/overview/AdminOverview.jsx](../src/admin/overview/AdminOverview.jsx) | KPI, doanh thu, biểu đồ trạng thái, bánh bán chạy và đơn gần đây. |
| [admin/orders/AdminOrders.jsx](../src/admin/orders/AdminOrders.jsx) | Tìm kiếm, lọc, phân trang và chuyển bước xử lý đơn. |
| [admin/catalog/AdminCatalog.jsx](../src/admin/catalog/AdminCatalog.jsx) | Danh sách bánh, tồn kho, lượt bán, lọc và phân trang. |
| [admin/reviews/AdminReviews.jsx](../src/admin/reviews/AdminReviews.jsx) | Kiểm duyệt và phản hồi đánh giá. |
| [admin/notifications/AdminNotificationCampaigns.jsx](../src/admin/notifications/AdminNotificationCampaigns.jsx) | Soạn, dự kiến người nhận, gửi, xem lịch sử và thống kê đọc. |
| [admin/notifications/AdminNotificationCampaigns.css](../src/admin/notifications/AdminNotificationCampaigns.css) | Bố cục giao diện chiến dịch thông báo. |

Sáu module ở gốc `src` cung cấp quy tắc cho cả giao diện và Node.js. [Dockerfile](../Dockerfile) sao chép chúng theo đường dẫn gốc. Ví dụ, frontend dùng `quoteOffers` để báo giá trước, server chạy lại cùng quy tắc trên giá danh mục của mình khi nhận đơn.

## Chạy local và hạ tầng

- Cài đúng dependency đã khóa bằng `npm ci`, rồi chạy `npm run dev`. [vite.config.js](../vite.config.js) giữ host `127.0.0.1`, cổng `5173` và `strictPort`. [package.json](../package.json) định nghĩa dev, build, lint, preview. [package-lock.json](../package-lock.json) khóa phiên bản phụ thuộc.
- Cấu hình API frontend bằng biến `VITE_API_URL` của môi trường local. Khi chạy backend với `node server.js`, dùng PostgreSQL thử nghiệm có schema tương thích và cấu hình riêng như mô tả trong [README](../README.md). Backend khởi động có thao tác chuẩn bị bảng thông báo, ghi quan sát tồn kho và dọn phiên hết hạn. Dùng dữ liệu cách ly cho thao tác ghi.
- GitHub giữ cây mã và lịch sử. Vercel phục vụ bản build frontend. Render chạy Node từ [Dockerfile](../Dockerfile). Supabase cung cấp PostgreSQL. [Chứng chỉ CA](../prod-ca-2021.crt) được backend dùng để xác minh kết nối.
- Khi học mã, có thể thu gọn `node_modules`, `dist`, `.git`, `.vercel` và `.local-data`. Đó là phụ thuộc, đầu ra build, metadata Git, artefact triển khai và dữ liệu chạy local. Tệp môi trường riêng nằm ngoài tài liệu.

Đọc tiếp [Bản đồ chức năng](FEATURE_MAP.md), [API](API_REFERENCE.md) và [Lược đồ dữ liệu](DATABASE_SCHEMA.md).
