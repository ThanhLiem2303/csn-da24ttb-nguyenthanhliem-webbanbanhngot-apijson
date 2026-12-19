import { useRef, useState } from 'react'
import { OrderStatus } from '../../features/orders/CustomerOrders.jsx'
import { isRetiredCake } from '../../retiredCakes.js'
import { cancellationReasons, nextOrderStatus, orderFilters } from '../../orderFlow.js'

const pageSize = 8
const timeZone = 'Asia/Ho_Chi_Minh'
const dateKey = new Intl.DateTimeFormat('en-CA', {
  timeZone, day: '2-digit', month: '2-digit', year: 'numeric',
})
const dateLabel = new Intl.DateTimeFormat('vi-VN', {
  timeZone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
const actionLabels = {
  confirmed: 'Xác nhận đơn',
  preparing: 'Bắt đầu chuẩn bị',
  delivering: 'Chuyển sang giao hàng',
  completed: 'Xác nhận hoàn thành',
}

function OrderCard({ order, cake, busy, orderWorkflow, updateOrder, formatPrice }) {
  const timestamp = Date.parse(order.createdAt)
  const items = order.items ?? []
  const firstItem = items[0]
  const image = !isRetiredCake(firstItem?.cakeId) && (firstItem?.imageUrl || cake?.imageUrl)
  const nextStatus = orderWorkflow ? nextOrderStatus(order.status) : order.status === 'pending' ? 'completed' : undefined
  const units = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)

  return (
    <article className="admin-store-order">
      <header>
        <div className="admin-store-order-heading">
          <OrderStatus status={order.status} />
          <h4>Đơn <span>#{order.id}</span></h4>
        </div>
        {Number.isFinite(timestamp) && (
          <time dateTime={new Date(timestamp).toISOString()}>{dateLabel.format(timestamp)}</time>
        )}
      </header>
      <div className="admin-store-order-body">
        <div className="admin-order-product">
          <span className="admin-list-thumb" aria-hidden="true">
            {image ? <img src={image} alt="" loading="lazy" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 13h16v7H4zm2 0V9h12v4m-6-4V5" /></svg>}
          </span>
          <div>
            <strong>{firstItem?.name || 'Chưa có thông tin món'}</strong>
            <small>{units} chiếc · {items.length} loại bánh</small>
          </div>
        </div>
        <div className="admin-store-order-customer">
          <small>Khách hàng</small>
          <strong>{order.customer?.name || 'Khách hàng'}</strong>
          {order.customer?.email && <span>{order.customer.email}</span>}
        </div>
        <div className="admin-order-payment">
          <div className="admin-store-order-total">
            <span>Tổng tiền</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
          {nextStatus && (
            <button className="button button-primary" type="button" disabled={busy || orderWorkflow === null} onClick={() => updateOrder(order.id, nextStatus)}>
              {orderWorkflow === null ? 'Đang kiểm tra…' : actionLabels[nextStatus]}
            </button>
          )}
        </div>
      </div>
      {order.status === 'cancelled' && cancellationReasons[order.cancellationReason] && (
        <p className="admin-order-cancellation">Lý do hủy: {cancellationReasons[order.cancellationReason]}</p>
      )}
      {items.length > 0 && (
        <details className="admin-store-order-items">
          <summary>
            <span>Chi tiết món <span className="admin-store-item-count">{items.length}</span></span>
            <span className="admin-store-order-chevron" aria-hidden="true" />
          </summary>
          <ul>
            {items.map((item, index) => (
              <li key={index}>
                <span>{item.name}{item.note && <small className="admin-order-item-note">Ghi chú: {item.note}</small>}</span>
                <span className="admin-store-item-quantity">× {item.quantity}</span>
                {item.price != null && Number.isFinite(Number(item.price)) && (
                  <strong>{formatPrice(item.price * item.quantity)}</strong>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  )
}

export default function AdminOrders({
  orders, cakes, filters, defaultFilters, setFilters, busy, refreshOrders, orderWorkflow, updateOrder, formatPrice, normalizeSearchText, targetId,
}) {
  const [page, setPage] = useState(1)
  const [datesOpen, setDatesOpen] = useState(Boolean(filters.from || filters.to))
  const heading = useRef(null)
  const cakeById = new Map(cakes.map(cake => [String(cake.id), cake]))
  const counts = Object.fromEntries(orderFilters.map(([status]) => [status, 0]))
  counts.all = orders.length
  for (const order of orders) {
    if (order.status !== 'all' && Object.hasOwn(counts, order.status)) counts[order.status] += 1
  }
  const statuses = orderWorkflow ? orderFilters : orderFilters.filter(([status]) => status === 'all' || counts[status] > 0 || status === 'pending' || status === 'completed')

  const query = normalizeSearchText(filters.query.trim().replace(/^#/, ''))
  const invalidDates = filters.from && filters.to && filters.from > filters.to
  const matching = invalidDates ? [] : orders.filter(order => {
    if (filters.status !== 'all' && filters.status !== order.status) return false
    if (filters.from || filters.to) {
      const timestamp = Date.parse(order.createdAt)
      if (!Number.isFinite(timestamp)) return false
      const parts = Object.fromEntries(dateKey.formatToParts(timestamp).map(part => [part.type, part.value]))
      const day = `${parts.year}-${parts.month}-${parts.day}`
      if ((filters.from && day < filters.from) || (filters.to && day > filters.to)) return false
    }
    if (!query) return true
    if (query === targetId) return order.id === targetId
    const items = (order.items ?? []).map(item => item.name)
    return normalizeSearchText([order.id, order.customer?.name, order.customer?.email, ...items].join(' ')).includes(query)
  })
  if (filters.sort === 'oldest') matching.reverse()
  if (filters.sort === 'total') matching.sort((a, b) => b.total - a.total)
  if (filters.sort === 'lowest') matching.sort((a, b) => a.total - b.total)

  const pageCount = Math.max(1, Math.ceil(matching.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const start = (currentPage - 1) * pageSize
  const displayed = matching.slice(start, start + pageSize)
  const filtered = Object.keys(defaultFilters).some(key => filters[key] !== defaultFilters[key])

  function changeFilter(key, value) {
    setFilters(current => ({ ...current, [key]: value }))
    setPage(1)
  }

  function resetFilters() {
    setFilters(defaultFilters)
    setPage(1)
  }

  function goToPage(nextPage) {
    setPage(nextPage)
    heading.current?.closest('.admin-store-viewport')?.scrollTo({ top: 0 })
  }

  return (
    <div className="admin-store-content admin-orders-workspace">
      <div className="admin-store-toolbar">
        <h3 id="admin-store-section-title" ref={heading}>Đơn hàng</h3>
        <button className="button button-outline" type="button" disabled={busy} onClick={refreshOrders}>
          {busy ? 'Đang cập nhật…' : 'Làm mới đơn hàng'}
        </button>
      </div>

      <div className="admin-list-controls">
        <div className="admin-list-chips" role="group" aria-label="Lọc theo trạng thái">
          {statuses.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filters.status === value} onClick={() => changeFilter('status', value)}>
              {label} <span>{counts[value]}</span>
            </button>
          ))}
        </div>
        <div className="admin-list-filter-row">
          <label className="admin-list-search-field">
            Tìm đơn hàng
            <input
              type="search"
              value={filters.query}
              onChange={event => changeFilter('query', event.target.value)}
              placeholder="Mã đơn, tên khách, email hoặc tên bánh"
            />
          </label>
          <label>
            Sắp xếp
            <select value={filters.sort} onChange={event => changeFilter('sort', event.target.value)}>
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="total">Tổng tiền cao nhất</option>
              <option value="lowest">Tổng tiền thấp nhất</option>
            </select>
          </label>
          <button
            className="button button-outline admin-date-filter-toggle"
            type="button"
            aria-expanded={datesOpen}
            aria-controls="admin-order-dates"
            data-active={Boolean(filters.from || filters.to)}
            onClick={() => setDatesOpen(!datesOpen)}
          >
            Lọc theo ngày
          </button>
        </div>
        <div className="admin-order-date-fields" id="admin-order-dates" hidden={!datesOpen}>
          <label>Từ ngày<input type="date" value={filters.from} onChange={event => changeFilter('from', event.target.value)} /></label>
          <label>Đến ngày<input type="date" value={filters.to} onChange={event => changeFilter('to', event.target.value)} /></label>
          {invalidDates && <p className="admin-order-date-error" role="alert">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}
        </div>
      </div>

      <div className="admin-store-toolbar admin-list-results">
        <p className="admin-store-count" role="status">
          {displayed.length ? `${start + 1}–${start + displayed.length} / ${matching.length} đơn hàng` : '0 đơn hàng'}
        </p>
        {filtered && <button type="button" className="button button-outline" onClick={resetFilters}>Xóa bộ lọc</button>}
      </div>

      {displayed.length ? (
        <div className="admin-order-list">
          {displayed.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              cake={cakeById.get(String(order.items?.[0]?.cakeId))}
              busy={busy}
              orderWorkflow={orderWorkflow}
              updateOrder={updateOrder}
              formatPrice={formatPrice}
            />
          ))}
        </div>
      ) : (
        <p className="admin-store-empty">{invalidDates ? 'Hãy chọn lại khoảng ngày.' : orders.length ? 'Không tìm thấy đơn hàng phù hợp.' : 'Chưa có đơn hàng nào.'}</p>
      )}

      {pageCount > 1 && (
        <nav className="admin-list-pagination" aria-label="Phân trang đơn hàng">
          <button type="button" className="button button-outline" disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)}>Trang trước</button>
          <span>Trang {currentPage} / {pageCount}</span>
          <button type="button" className="button button-outline" disabled={currentPage === pageCount} onClick={() => goToPage(currentPage + 1)}>Trang sau</button>
        </nav>
      )}
    </div>
  )
}
