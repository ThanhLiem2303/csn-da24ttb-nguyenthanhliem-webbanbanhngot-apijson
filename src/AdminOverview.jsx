import { useState } from 'react'
import { OrderStatus } from './CustomerOrders.jsx'

const dayLength = 86_400_000
const vietnamOffset = 7 * 60 * 60 * 1000
const dateLabel = new Intl.DateTimeFormat('vi-VN', { timeZone: 'UTC', day: '2-digit', month: '2-digit' })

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
  let pendingOrders = 0
  let completedOrders = 0
  let cancelledOrders = 0
  let totalOrders = 0
  let revenue = 0
  const products = new Map()

  for (const order of orders) {
    const createdDay = dayNumber(Date.parse(order.createdAt))
    if (createdDay >= first && createdDay <= today) {
      totalOrders += 1
      if (order.status === 'pending') pendingOrders += 1
      if (order.status === 'completed') completedOrders += 1
      if (order.status === 'cancelled') cancelledOrders += 1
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
      products.set(key, { key, name: item.name, quantity: (previous?.quantity || 0) + quantity })
    }
  }

  const bestSellers = [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 3)
  return { days, revenue, pendingOrders, completedOrders, cancelledOrders, totalOrders, bestSellers }
}

export default function AdminOverview({
  orders, recentOrders, cakes, catalogLoading, catalogError, busy, refreshOrders, openOrders, openCatalog, formatPrice,
}) {
  const [period, setPeriod] = useState(7)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const { days, revenue, pendingOrders, completedOrders, cancelledOrders, totalOrders, bestSellers } = summarizePeriod(orders, period)
  const inProgressOrders = totalOrders - completedOrders - pendingOrders - cancelledOrders
  const percent = count => totalOrders ? (count / totalOrders) * 100 : 0
  const completedPercent = percent(completedOrders)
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
        <h3 id="admin-store-section-title">Tổng quan</h3>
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

      <dl className="admin-overview-metrics">
        <div><dt>Doanh thu ghi nhận</dt><dd>{formatPrice(revenue)}</dd></div>
        <div><dt>Đơn tạo trong kỳ</dt><dd>{totalOrders}</dd></div>
        <div><dt>Tỷ lệ đã hoàn tất</dt><dd>{totalOrders ? `${Math.round(completedPercent)}%` : '—'}</dd></div>
      </dl>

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
              style={{
                '--completed-share': `${completedPercent}%`,
                '--pending-end': `${percent(completedOrders + pendingOrders)}%`,
                '--progress-end': `${percent(totalOrders - cancelledOrders)}%`,
              }}
              aria-hidden="true"
            >
              <div><strong>{totalOrders}</strong><span>đơn</span></div>
            </div>
            <dl className="admin-order-chart-legend">
              <div><dt>Đã hoàn tất</dt><dd>{completedOrders}</dd></div>
              <div><dt>Chờ xác nhận</dt><dd>{pendingOrders}</dd></div>
              <div><dt>Đang xử lý</dt><dd>{inProgressOrders}</dd></div>
              <div><dt>Đã hủy</dt><dd>{cancelledOrders}</dd></div>
            </dl>
          </div>
          <button className="button button-outline" type="button" onClick={() => openOrders('pending')}>Xem đơn chờ</button>
        </section>

        <section className="admin-chart-card admin-best-sellers" aria-labelledby="admin-best-sellers-title">
          <h4 id="admin-best-sellers-title">Bánh bán chạy</h4>
          <p>Số lượng từ các đơn đã hoàn tất</p>
          {bestSellers.length ? (
            <ol className="admin-best-seller-list">
              {bestSellers.map(product => (
                <li key={product.key}>
                  <span>{product.name}</span><strong>{product.quantity} chiếc</strong>
                  <div aria-hidden="true"><span style={{ width: `${product.quantity / bestSellers[0].quantity * 100}%` }} /></div>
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
              <ul className="admin-recent-orders">
                {recentOrders.map(order => (
                  <li key={order.id}>
                    <button type="button" onClick={() => openOrders('all', order.id)}>
                      <span className="admin-recent-customer"><strong>{order.customer?.name || `Đơn #${order.id}`}</strong><small>#{order.id}</small></span>
                      <span className="admin-recent-amount">
                        <strong>{formatPrice(order.total)}</strong>
                        <OrderStatus status={order.status} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="admin-chart-empty">Chưa có đơn hàng nào.</p>}
          </section>
          <section className="admin-chart-card admin-overview-catalog">
            <div>
              <h4>Danh mục bánh</h4>
              <p>{catalogLoading ? 'Đang tải…' : catalogError || `${cakes.length} loại · ${outOfStock} hết hàng`}</p>
            </div>
            <button className="button button-outline" type="button" onClick={openCatalog}>Xem danh mục</button>
          </section>
        </aside>
      </div>

    </>
  )
}
