import { getOrderHistory, orderStatuses } from './src/orderFlow.js'
import { isCouponActive, shopCoupons, vietnamToday } from './src/shopOffers.js'
import { requestStatuses } from './src/customRequestFlow.js'

const customCustomerTitles = {
  quoted: 'Bánh đặt riêng đã được báo giá', preparing: 'Tiệm bắt đầu làm bánh',
  ready: 'Bánh đã sẵn sàng nhận', completed: 'Đã bàn giao bánh đặt riêng',
  rejected: 'Yêu cầu đặt bánh đã bị từ chối', cancelled: 'Yêu cầu đặt bánh đã được hủy',
}

export function customRequestNotifications(requests, admin = false) {
  return requests.flatMap(request => request.history.flatMap(({ status, actor, at }) => {
    const title = admin ? actor === 'customer' && (
      status === 'confirmed' ? 'Khách hàng đã đồng ý báo giá' : 'Khách hàng đã từ chối báo giá'
    ) : actor === 'admin' && customCustomerTitles[status]
    if (!title) return []
    return [{
      id: `custom-workflow:${request.id}:${status}`, type: 'order', icon: 'chef', title,
      message: `Yêu cầu #${request.requestCode || request.id} · ${requestStatuses[status]}.`,
      createdAt: at,
      ...(admin ? { target: { section: 'custom-requests', id: request.id } } : { requestId: request.id }),
    }]
  }))
}

const orderTitles = {
  pending: 'Tiệm đã nhận đơn hàng',
  confirmed: 'Đơn hàng đã được xác nhận',
  preparing: 'Tiệm đang chuẩn bị bánh',
  delivering: 'Bánh đang trên đường đến bạn',
  completed: 'Đơn hàng đã hoàn thành',
  cancelled: 'Đơn hàng đã được hủy',
}
const orderIcons = {
  pending: 'bag', confirmed: 'package-check', preparing: 'chef',
  delivering: 'truck', completed: 'complete', cancelled: 'cancel',
}

export function notificationEvents(user, orders, now = Date.now()) {
  const events = []
  for (const order of orders) {
    if (order.userId !== user.id) continue
    const history = getOrderHistory(order)
    const orderNumber = '#' + order.id
    for (const { status, at } of history) {
      if (!Object.hasOwn(orderTitles, status) || !Number.isFinite(Date.parse(at))) continue
      events.push({
        id: `order:${order.id}:${status}`, type: 'order', icon: orderIcons[status],
        title: orderTitles[status], message: `Đơn ${orderNumber}. ${orderStatuses[status].description}`,
        createdAt: at, orderId: order.id, orderStatus: order.status,
      })
      if (status === 'completed') {
        events.push({
          id: `review:${order.id}`, type: 'review', icon: 'review', title: 'Chia sẻ cảm nhận của bạn',
          message: `Bạn có thể đánh giá bánh đã mua trong đơn ${orderNumber}.`,
          createdAt: at, orderId: order.id,
        })
      }
    }
  }

  const today = vietnamToday(now)
  const joined = Date.parse(user.createdAt)
  for (const coupon of shopCoupons) {
    if (!isCouponActive(coupon, today)) continue
    const starts = coupon.from ? Date.parse(coupon.from + 'T00:00:00+07:00') : joined
    events.push({
      id: `offer:${coupon.code}:${coupon.from ?? 'ongoing'}`, type: 'offer', icon: 'offer',
      title: coupon.label, message: `Nhập mã ${coupon.code} để được giảm ${coupon.percent}%.`,
      createdAt: new Date(Math.max(joined, starts)).toISOString(),
    })
  }

  return events.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function adminNotificationEvents(store, stockEvents, now = Date.now()) {
  const events = []
  for (const order of store.orders) {
    const target = { section: 'orders', id: order.id }
    events.push({
      id: `new-order:${order.id}`, type: 'order', icon: 'bag',
      title: 'Có đơn hàng mới', message: `Khách vừa đặt đơn #${order.id}.`,
      createdAt: order.createdAt, target, orderStatus: order.status,
    })
    const cancelledAt = order.cancelledAt || getOrderHistory(order).find(entry => entry.status === 'cancelled')?.at
    if (cancelledAt) events.push({
      id: `cancelled-order:${order.id}`, type: 'order', icon: 'cancel',
      title: 'Khách hàng đã hủy đơn', message: `Đơn #${order.id} đã được hủy.`,
      createdAt: cancelledAt, target, orderStatus: order.status,
    })
  }
  for (const request of store.customRequests) {
    events.push({
      id: `custom-request:${request.id}`, type: 'order', icon: 'chef',
      title: 'Có yêu cầu đặt bánh riêng', message: `${request.type} · Ngày nhận ${request.pickupDate.split('-').reverse().join('/')}.`,
      createdAt: request.createdAt, target: { section: 'custom-requests', id: request.id },
    })
  }
  for (const review of store.reviews) {
    events.push({
      id: `new-review:${review.id}`, type: 'review', icon: 'review',
      title: 'Có đánh giá sản phẩm mới', message: `${review.cakeName} nhận được đánh giá ${review.rating}/5 sao.`,
      createdAt: review.createdAt, target: { section: 'reviews', id: review.id },
    })
  }
  for (const stock of stockEvents) {
    events.push({
      id: `stock:${stock.id}`, type: 'stock', icon: stock.state === 'out' ? 'cancel' : 'order',
      title: stock.state === 'out' ? 'Sản phẩm hết hàng' : 'Sản phẩm sắp hết hàng',
      message: `${stock.name} · Còn ${stock.stock} chiếc tại thời điểm ghi nhận.`,
      createdAt: new Date(stock.createdAt).toISOString(), target: { section: 'catalog', id: stock.productId },
    })
  }
  for (const coupon of shopCoupons) {
    if (!coupon.to) continue
    const ends = Date.parse(coupon.to + 'T00:00:00+07:00')
    const starts = coupon.from ? Date.parse(coupon.from + 'T00:00:00+07:00') : -Infinity
    const noticeAt = Math.max(starts, ends - 2 * 86400000)
    if (now < noticeAt) continue
    events.push({
      id: `offer-ending:${coupon.code}:${coupon.to}`, type: 'offer', icon: 'offer',
      title: 'Ưu đãi sắp hết hạn', message: `Mã ${coupon.code} có hiệu lực đến hết ngày ${coupon.to.split('-').reverse().join('/')}.`,
      createdAt: new Date(noticeAt).toISOString(), target: { section: 'offers' },
    })
  }
  return events.filter(event => Number.isFinite(Date.parse(event.createdAt)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}
