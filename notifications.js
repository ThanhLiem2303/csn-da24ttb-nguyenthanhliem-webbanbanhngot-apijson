import { getOrderHistory, orderStatuses } from './src/orderFlow.js'
import { isCouponActive, shopCoupons, vietnamToday } from './src/shopOffers.js'

const orderTitles = {
  pending: 'Tiệm đã nhận đơn hàng',
  confirmed: 'Đơn hàng đã được xác nhận',
  preparing: 'Tiệm đang chuẩn bị bánh',
  delivering: 'Bánh đang trên đường đến bạn',
  completed: 'Đơn hàng đã hoàn thành',
  cancelled: 'Đơn hàng đã được hủy',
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
        id: `order:${order.id}:${status}`, type: 'order', icon: status === 'delivering' ? 'truck' : 'order',
        title: orderTitles[status], message: `Đơn ${orderNumber}. ${orderStatuses[status].description}`,
        createdAt: at, orderId: order.id,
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
