import { useState } from 'react'
import { OrderStatus } from '../../features/orders/CustomerOrders.jsx'
import { orderStatuses } from '../../orderFlow.js'

const dayLength = 86_400_000
const vietnamOffset = 7 * 60 * 60 * 1000
const dateLabel = new Intl.DateTimeFormat('vi-VN', { timeZone: 'UTC', day: '2-digit', month: '2-digit' })
const orderDate = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })
const statusColors = {
  completed: '#82A994', pending: '#D6AE70', confirmed: '#8DAFC6',
  preparing: '#D59675', delivering: '#AA96C0', cancelled: '#CA8898',
}
const metricIcons = [
  'M3 5h18v14H3zM8 12h.01m8 0h.01M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  'M6 3h12v18H6zM9 8h6m-6 4h6m-6 4h4',
  'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  'M3 8l9-5 9 5v8l-9 5-9-5zm0 0 9 5 9-5m-9 5v8',
]

function dayNumber(timestamp) {
  return Math.floor((timestamp + vietnamOffset) / dayLength)
}

function summarizePeriod(orders, period) {
  const today = dayNumber(Date.now())
  const first = today - period + 1
  const days = Array.from({ length: period }, (_, index) => ({
    date: dateLabel.format((first + index) * dayLength),
    amount: 0,
    completed: 0,
  }))
  const counts = Object.fromEntries(Object.keys(orderStatuses).map(status => [status, 0]))
  let totalOrders = 0
  let revenue = 0
  const products = new Map()

  for (const order of orders) {
    const createdDay = dayNumber(Date.parse(order.createdAt))
    if (createdDay >= first && createdDay <= today) {
      totalOrders += 1
      if (Object.hasOwn(counts, order.status)) counts[order.status] += 1
    }
    if (order.status !== 'completed') continue
    const completedDay = dayNumber(Date.parse(order.completedAt || order.createdAt))
    const day = days[completedDay - first]
    if (!day) continue
    const amount = Number(order.total)
    day.completed += 1
    if (Number.isFinite(amount) && amount >= 0) {
      day.amount += amount
      revenue += amount
    }
    for (const item of order.items ?? []) {
      const key = item.cakeId ?? item.name
      const quantity = Number(item.quantity)
      if (!Number.isFinite(quantity) || quantity <= 0) continue
      const previous = products.get(key)
      products.set(key, { key, cakeId: item.cakeId, name: item.name, quantity: (previous?.quantity || 0) + quantity })
    }
  }

  const bestSellers = [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 3)
  return { days, revenue, counts, totalOrders, bestSellers }
}

export default function AdminOverview({
  orders, recentOrders, cakes, catalogLoading, catalogError, busy, ordersError, refreshOrders, openOrders, openCatalog, formatPrice,
}) {
  const [period, setPeriod] = useState(7)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const { days, revenue, counts, totalOrders, bestSellers } = summarizePeriod(orders, period)
  const percent = count => totalOrders ? (count / totalOrders) * 100 : 0
  const breakdown = Object.entries(statusColors).map(([status, color]) => ({
    label: orderStatuses[status].label, color, count: counts[status],
  }))
  const unknown = totalOrders - Object.values(counts).reduce((sum, count) => sum + count, 0)
  if (unknown) breakdown.push({ label: 'Chưa xác định', color: '#B6A9A5', count: unknown })
  let offset = 0
  const segments = breakdown.filter(item => item.count > 0).map(item => {
    const start = offset
    offset += item.count
    return `${item.color} ${percent(start)}% ${percent(offset)}%`
  })
  const orderDataUnavailable = orders.length === 0 && (busy || ordersError)
  const maxRevenue = Math.max(0, ...days.map(day => day.amount))
  const points = days.map((day, index) => ({
    x: ((index + 0.5) / days.length) * 100,
    y: maxRevenue ? 92 - (day.amount / maxRevenue) * 84 : 92,
  }))
  const lineTop = points.map(({ x, y }) => `${x}% ${y - 1}%`)
  const lineBottom = points.toReversed().map(({ x, y }) => `${x}% ${y + 1}%`)
  const trendLine = `polygon(${[...lineTop, ...lineBottom].join(', ')})`
  const trendArea = `polygon(${points[0].x}% 92%, ${points.map(({ x, y }) => `${x}% ${y}%`).join(', ')}, ${points.at(-1).x}% 92%)`
  const lastSale = days.findLastIndex(day => day.completed > 0)
  const activeIndex = selectedIndex ?? (lastSale >= 0 ? lastSale : period - 1)
  const activeDay = days[activeIndex]
  const outOfStock = cakes.filter(cake => Number(cake.stock) <= 0).length
  const cakeImages = new Map(cakes.map(cake => [String(cake.id), cake.imageUrl]))

  function selectPeriod(nextPeriod) {
    setPeriod(nextPeriod)
    setSelectedIndex(null)
  }

  function handleChartKeys(event, index) {
    let next
    switch (event.key) {
      case 'ArrowLeft': next = Math.max(0, index - 1); break
      case 'ArrowRight': next = Math.min(days.length - 1, index + 1); break
      case 'Home': next = 0; break
      case 'End': next = days.length - 1; break
      default: return
    }
    event.preventDefault()
    setSelectedIndex(next)
    event.currentTarget.parentElement.querySelectorAll('button')[next].focus()
  }

  return (
    <>
      <div className="admin-store-toolbar">
        <h3 id="admin-store-section-title">Báo cáo hoạt động</h3>
        <div className="admin-overview-actions">
          <div className="admin-period-switch" role="group" aria-label="Khoảng thời gian báo cáo">
            {[7, 30].map(value => (
              <button type="button" key={value} aria-pressed={period === value} onClick={() => selectPeriod(value)}>
                {value} ngày
              </button>
            ))}
          </div>
          <button className="button button-outline" type="button" disabled={busy} onClick={refreshOrders}>
            {busy ? 'Đang cập nhật…' : 'Làm mới đơn hàng'}
          </button>
        </div>
      </div>

      {ordersError && <p className="form-error" role="alert">{ordersError}{orders.length > 0 && ' Đang hiển thị dữ liệu đã tải trước đó.'}</p>}
      {busy && <p className="admin-premium-loading" role="status">Đang cập nhật dữ liệu đơn hàng…</p>}
      <dl className="admin-overview-metrics">
        {[
          ['Doanh thu ghi nhận', formatPrice(revenue), `Đơn hoàn tất · ${period} ngày`],
          ['Tổng đơn hàng', totalOrders, `Đơn tạo trong ${period} ngày`],
          ['Chờ xác nhận', counts.pending, `Đơn tạo trong ${period} ngày`],
          ['Tổng sản phẩm', cakes.length, 'Trong danh mục hiện tại'],
        ].map(([label, value, caption], index) => (
          <div key={label}>
            <dt><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={metricIcons[index]} /></svg>{label}</dt>
            <dd>{(index === 3 ? catalogLoading || catalogError : orderDataUnavailable) ? '—' : value}</dd>
            <small>{caption}</small>
          </div>
        ))}
      </dl>

      {!orderDataUnavailable && (
      <div className="admin-overview-charts">
        <section className="admin-chart-card admin-revenue-card" aria-labelledby="admin-revenue-title">
          <div className="admin-chart-heading">
            <div>
              <h4 id="admin-revenue-title">Doanh thu theo ngày</h4>
              <p>Theo ngày hoàn tất đơn, giờ Việt Nam</p>
            </div>
            <p className="admin-revenue-day" aria-live="polite">
              <span>{activeDay.date} · {activeDay.completed} đơn</span>
              <strong>{formatPrice(activeDay.amount)}</strong>
            </p>
          </div>
          <div className="admin-revenue-chart">
            <div className="admin-revenue-scale" aria-hidden="true">
              {maxRevenue > 0 && <span>{formatPrice(maxRevenue)}</span>}
              <span>0 đ</span>
            </div>
            <div className="admin-revenue-plot">
              <div className="admin-revenue-series" role="group" aria-label="Doanh thu từng ngày" style={{ '--day-count': days.length }}>
                <span className="admin-revenue-area" style={{ clipPath: trendArea }} aria-hidden="true" />
                <span className="admin-revenue-line" style={{ clipPath: trendLine }} aria-hidden="true" />
                {days.map((day, index) => {
                  const label = `${day.date} · ${formatPrice(day.amount)} · ${day.completed} đơn hoàn tất`
                  return (
                    <button
                      key={day.date}
                      type="button"
                      tabIndex={index === activeIndex ? 0 : -1}
                      aria-pressed={index === activeIndex}
                      aria-label={label}
                      title={label}
                      onClick={() => setSelectedIndex(index)}
                      onKeyDown={event => handleChartKeys(event, index)}
                    >
                      <span style={{ top: `${points[index].y}%` }} />
                    </button>
                  )
                })}
              </div>
              <div className="admin-revenue-dates" aria-hidden="true">
                <span>{days[0].date}</span>
                <span>{days[Math.floor(period / 2)].date}</span>
                <span>{days[period - 1].date}</span>
              </div>
            </div>
          </div>
          {lastSale < 0 && <p className="admin-chart-empty">Chưa có đơn hoàn tất trong khoảng này.</p>}
        </section>

        <section className="admin-chart-card admin-order-chart" aria-labelledby="admin-order-chart-title">
          <h4 id="admin-order-chart-title">Cơ cấu đơn hàng</h4>
          <p>Trạng thái của đơn tạo trong kỳ</p>
          <div className="admin-order-chart-body">
            <div
              className="admin-order-chart-ring"
              data-empty={totalOrders === 0}
              style={segments.length ? { background: `conic-gradient(${segments.join(', ')})` } : undefined}
              aria-hidden="true"
            >
              <div><strong>{totalOrders}</strong><span>đơn</span></div>
            </div>
            <dl className="admin-order-chart-legend">
              {breakdown.map(({ label, color, count }) => (
                <div key={label} style={{ '--status-color': color }}><dt>{label}</dt><dd>{count} · {percent(count).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%</dd></div>
              ))}
            </dl>
          </div>
          <button className="button button-outline" type="button" onClick={() => openOrders('pending')}>Xem đơn chờ</button>
        </section>

        <section className="admin-chart-card admin-best-sellers" aria-labelledby="admin-best-sellers-title">
          <h4 id="admin-best-sellers-title">Bánh bán chạy</h4>
          <p>Số lượng từ các đơn đã hoàn tất</p>
          {bestSellers.length ? (
            <ol className="admin-best-seller-list">
              {bestSellers.map((product, index) => (
                <li key={product.key} className="admin-bestseller-row">
                  <span className="admin-bestseller-rank" aria-label={`Hạng ${index + 1}`}>{index + 1}</span>
                  <span className="admin-bestseller-thumb" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 13h16v7H4zm2 0V9h12v4m-6-4V5" /></svg>
                    {cakeImages.get(String(product.cakeId)) && <img src={cakeImages.get(String(product.cakeId))} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true }} />}
                  </span>
                  <span className="admin-bestseller-name">
                    {product.name}
                    <span className="admin-bestseller-bar" aria-hidden="true"><span style={{ width: `${product.quantity / bestSellers[0].quantity * 100}%` }} /></span>
                  </span>
                  <strong>{product.quantity} chiếc</strong>
                </li>
              ))}
            </ol>
          ) : <p className="admin-chart-empty">Chưa có bánh bán trong khoảng này.</p>}
        </section>

        <aside className="admin-recent" aria-labelledby="admin-recent-title">
          <section className="admin-chart-card">
            <div className="admin-store-toolbar admin-recent-heading">
              <h4 id="admin-recent-title">Đơn gần đây</h4>
              <button className="button button-outline" type="button" onClick={() => openOrders()}>Xem tất cả</button>
            </div>
            {recentOrders.length ? (
              <div className="admin-premium-table-wrap" tabIndex={0} role="region" aria-labelledby="admin-recent-title">
                <table className="admin-premium-table" aria-labelledby="admin-recent-title">
                  <thead><tr><th scope="col">Mã đơn</th><th scope="col">Khách hàng</th><th scope="col">Tổng tiền</th><th scope="col">Trạng thái</th><th scope="col">Thời gian đặt</th><th scope="col">Chi tiết</th></tr></thead>
                  <tbody>{recentOrders.map(order => (
                    <tr key={order.id}>
                      <td>#{order.id}</td><td>{order.customer?.name || '—'}</td><td>{formatPrice(order.total)}</td>
                      <td><OrderStatus status={order.status} /></td>
                      <td>{Number.isFinite(Date.parse(order.createdAt)) ? <time dateTime={order.createdAt}>{orderDate.format(new Date(order.createdAt))}</time> : '—'}</td>
                      <td><button type="button" className="button button-outline" aria-label={`Xem chi tiết đơn ${order.id}`} onClick={() => openOrders('all', order.id)}>Xem</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="admin-chart-empty">Chưa có đơn hàng nào.</p>}
          </section>
        </aside>
      </div>
      )}
      <section className="admin-chart-card admin-overview-catalog">
        <div>
          <h4>Danh mục bánh</h4>
          <p>{catalogLoading ? 'Đang tải…' : catalogError || `${cakes.length} loại · ${outOfStock} hết hàng`}</p>
        </div>
        <button className="button button-outline" type="button" onClick={openCatalog}>Xem danh mục</button>
      </section>

    </>
  )
}
