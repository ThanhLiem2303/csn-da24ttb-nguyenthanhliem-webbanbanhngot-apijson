export const orderProgress = ['pending', 'confirmed', 'preparing', 'delivering', 'completed']

export const orderStatuses = {
  pending: { label: 'Chờ xác nhận', description: 'Tiệm đã nhận yêu cầu đặt bánh.' },
  confirmed: { label: 'Đã xác nhận', description: 'Tiệm đã xác nhận đơn.' },
  preparing: { label: 'Đang chuẩn bị', description: 'Tiệm đang chuẩn bị bánh.' },
  delivering: { label: 'Đang giao', description: 'Bánh đang được chuyển đến bạn.' },
  completed: { label: 'Hoàn thành', description: 'Đơn hàng đã hoàn tất.' },
  cancelled: { label: 'Đã hủy', description: 'Đơn hàng đã được hủy.' },
}

export const orderFilters = [
  ['all', 'Tất cả'],
  ...Object.entries(orderStatuses).map(([status, { label }]) => [status, label]),
]

export const cancellationReasons = {
  products: 'Tôi muốn thay đổi sản phẩm',
  address: 'Tôi nhập sai địa chỉ nhận hàng',
  payment: 'Tôi muốn thay đổi phương thức thanh toán',
  changed_mind: 'Tôi không còn nhu cầu',
  other: 'Lý do khác',
}

export function nextOrderStatus(status) {
  const index = orderProgress.indexOf(status)
  return index < 0 ? undefined : orderProgress[index + 1]
}

export function getOrderHistory(order) {
  const history = new Map()
  for (const event of Array.isArray(order.statusHistory) ? order.statusHistory : []) {
    if (event && Object.hasOwn(orderStatuses, event.status) && Number.isFinite(Date.parse(event.at))) {
      if (!history.has(event.status)) history.set(event.status, event)
    }
  }
  const timestamps = { pending: order.createdAt, completed: order.completedAt, cancelled: order.cancelledAt }
  for (const [status, at] of Object.entries(timestamps)) {
    if (Number.isFinite(Date.parse(at)) && !history.has(status)) history.set(status, { status, at })
  }
  return [...history.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}
