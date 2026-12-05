import { useEffect, useRef, useState } from 'react'
import { ShopDialog } from './ShopActions.jsx'
import { ReviewFormDialog } from './ProductReviews.jsx'
import { cancellationReasons, getOrderHistory, orderFilters, orderProgress, orderStatuses } from './orderFlow.js'
import { isRetiredCake } from './retiredCakes.js'
import './CustomerOrders.css'

const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
})
const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

function OrderIcon({ name }) {
  const paths = {
    bag: 'M5 8h14l1 12H4L5 8Zm4 2V6a3 3 0 0 1 6 0v4',
    user: 'M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-7 8a7 7 0 0 1 14 0',
    heart: 'M12 20S4 15 4 9.5a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8C20 15 12 20 12 20Z',
    logout: 'M10 5H5v14h5m1-7h9m-4-4 4 4-4 4',
    check: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0ZM8.5 12l2.2 2.2 4.8-4.9',
    warning: 'm10.3 4.9-7.1 12.3A1.8 1.8 0 0 0 4.8 20h14.4a1.8 1.8 0 0 0 1.6-2.8L13.7 4.9a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01',
  }
  return (
    <svg className="customer-order-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

export function CustomerAccountMenu({ user, onProfile, onOrders, onFavorites, onSignOut }) {
  const menu = useRef(null)
  useEffect(() => {
    const element = menu.current
    function closeOutside(event) {
      if (!element.contains(event.target)) element.open = false
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape' || !element.open) return
      element.open = false
      element.querySelector('summary').focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    element.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      element.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  function choose(action) {
    menu.current.open = false
    menu.current.querySelector('summary').focus()
    action()
  }

  return (
    <details className="customer-account-menu" ref={menu}>
      <summary className="header-account is-signed-in" aria-label={`Tài khoản ${user.name}`}>
        <span className="header-account-label">{user.name}</span>
        <span className="header-account-icon"><OrderIcon name="user" /></span>
        <span className="customer-account-chevron" aria-hidden="true" />
      </summary>
      <div className="customer-account-panel">
        <div className="customer-account-profile">
          <span><OrderIcon name="user" /></span>
          <div><strong>{user.name}</strong><small>{user.email}</small></div>
        </div>
        <button type="button" onClick={() => choose(onProfile)}><OrderIcon name="user" />Thông tin cá nhân</button>
        <button className="customer-account-orders" type="button" onClick={() => choose(onOrders)}><OrderIcon name="bag" />Đơn hàng của tôi</button>
        <button type="button" onClick={() => choose(onFavorites)}><OrderIcon name="heart" />Sản phẩm yêu thích</button>
        <button className="customer-account-logout" type="button" onClick={() => choose(onSignOut)}><OrderIcon name="logout" />Đăng xuất</button>
      </div>
    </details>
  )
}

export function OrderStatus({ status }) {
  return <span className="customer-order-status" data-status={status}>{orderStatuses[status]?.label || 'Đang cập nhật'}</span>
}

function OrderTime({ value, withTime = false }) {
  const date = Date.parse(value)
  return Number.isFinite(date)
    ? <time dateTime={value}>{(withTime ? dateTimeFormat : dateFormat).format(date)}</time>
    : null
}

function OrderProduct({ item, cakes, formatPrice }) {
  const image = !isRetiredCake(item.cakeId) && (item.imageUrl || cakes.get(String(item.cakeId))?.imageUrl)
  return (
    <div className="customer-order-product">
      <span className="customer-order-thumb">
        {image ? <img src={image} alt="" loading="lazy" /> : <OrderIcon name="bag" />}
      </span>
      <div>
        <strong>{item.name}</strong>
        <small>Số lượng {item.quantity}</small>
        {item.price != null && <small className="customer-order-unit-price">{formatPrice(item.price)}/chiếc</small>}
        {item.note && <small>Ghi chú: {item.note}</small>}
      </div>
    </div>
  )
}

function OrderDetails({ order, cakes, formatPrice, canCancel, onCancel, onClose }) {
  const history = new Map(getOrderHistory(order).map(entry => [entry.status, entry.at]))
  const steps = order.status === 'cancelled' ? ['pending', 'cancelled'] : orderProgress
  return (
    <ShopDialog title="Chi tiết đơn hàng" className="customer-order-detail-dialog" onClose={onClose}>
      <div className="customer-order-detail-heading">
        <div><strong>#{order.id}</strong><small>Ngày đặt <OrderTime value={order.createdAt} withTime /></small></div>
        <OrderStatus status={order.status} />
      </div>
      <div className="customer-order-detail-items">
        {order.items?.map((item, index) => <OrderProduct key={index} item={item} cakes={cakes} formatPrice={formatPrice} />)}
      </div>
      <dl className="customer-order-totals">
        {Number(order.discount) > 0 && <>
          <dt>Tạm tính</dt><dd>{formatPrice(order.subtotal)}</dd>
          <dt>Giảm giá{order.couponCode && ` · ${order.couponCode}`}</dt><dd>−{formatPrice(order.discount)}</dd>
        </>}
        <dt>Tổng tiền</dt><dd>{formatPrice(order.total)}</dd>
      </dl>
      <section className="customer-order-progress">
        <h3>Tiến độ đơn hàng</h3>
        <ol>
          {steps.map(status => (
            <li key={status} data-status={status} data-reached={history.has(status) || status === order.status}
              aria-current={status === order.status ? 'step' : undefined}>
              <span className="customer-order-step-dot" aria-hidden="true" />
              <div>
                <strong>{orderStatuses[status].label}</strong>
                {(history.has(status) || status === order.status) && <small>{orderStatuses[status].description}</small>}
                {history.has(status) && <small><OrderTime value={history.get(status)} withTime /></small>}
                {status === 'cancelled' && cancellationReasons[order.cancellationReason] &&
                  <small>Lý do: {cancellationReasons[order.cancellationReason]}</small>}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="customer-order-actions">
        <button type="button" className="button button-outline" onClick={onClose}>Quay lại</button>
        {canCancel && <button type="button" className="button customer-order-danger" onClick={() => onCancel(order)}>Hủy đơn hàng</button>}
      </div>
    </ShopDialog>
  )
}

function CancelOrderDialog({ order, onConfirm, onClose }) {
  const [reason, setReason] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  function close() {
    if (!pending) onClose()
  }
  async function submit(event) {
    event.preventDefault()
    if (!reason || pending) return
    setPending(true)
    setError('')
    try {
      await onConfirm(order.id, reason)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }
  return (
    <ShopDialog title={<><span className="customer-order-emblem"><OrderIcon name="warning" /></span>Hủy đơn hàng?</>} className="customer-order-cancel-dialog" onClose={close} closeDisabled={pending}>
      <div className="customer-order-cancel-intro">
        <p>Bạn muốn hủy đơn hàng <strong>#{order.id}</strong>?</p>
      </div>
      <form className="customer-order-cancel-form" onSubmit={submit}>
        <fieldset disabled={pending}>
          <legend>Lý do hủy đơn hàng</legend>
          {Object.entries(cancellationReasons).map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} required />
              {label}
            </label>
          ))}
        </fieldset>
        <p className="customer-order-cancel-note">Đơn đã hủy sẽ không thể khôi phục.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="customer-order-actions">
          <button type="button" className="button button-outline" onClick={close} disabled={pending}>Quay lại</button>
          <button type="submit" className="button button-primary" disabled={!reason || pending}>
            {pending ? 'Đang hủy…' : 'Xác nhận hủy'}
          </button>
        </div>
      </form>
    </ShopDialog>
  )
}

export function OrderSuccessDialog({ order, formatPrice, onViewOrders, onClose }) {
  return (
    <ShopDialog title="Đặt hàng thành công!" className="customer-order-success-dialog" onClose={onClose}>
      <span className="customer-order-emblem"><OrderIcon name="check" /></span>
      <p>Cảm ơn bạn đã lựa chọn Góc Ngọt Bakery.</p>
      <dl className="customer-order-totals">
        <dt>Mã đơn hàng</dt><dd>#{order.id}</dd>
        <dt>Tổng tiền</dt><dd>{formatPrice(order.total)}</dd>
        <dt>Trạng thái</dt><dd><OrderStatus status={order.status} /></dd>
      </dl>
      <button className="button button-primary" type="button" onClick={() => onViewOrders(order.id)}>
        <OrderIcon name="bag" /> Xem đơn hàng của tôi
      </button>
      <button className="button button-outline" type="button" onClick={onClose}>Tiếp tục mua sắm</button>
    </ShopDialog>
  )
}

export function CustomerOrders({
  signedIn, loadOrders, cancelOrder, submitReview, cakes, formatPrice, highlightedOrderId, onReorder, onSignIn, onClose,
}) {
  const [result, setResult] = useState(null)
  const [filter, setFilter] = useState('all')
  const [term, setTerm] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [detailId, setDetailId] = useState('')
  const [cancelling, setCancelling] = useState(null)
  const [reviewOrder, setReviewOrder] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!signedIn) return
    const controller = new AbortController()
    loadOrders(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult(data)
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ error: error.message, status: error.status })
    })
    return () => controller.abort()
  }, [signedIn, loadOrders, reloadKey])

  const allOrders = result?.orders || []
  const query = term.trim().replace(/^#/, '').toLowerCase()
  const orders = allOrders.filter(order =>
    (filter === 'all' || filter === order.status) &&
    String(order.id).toLowerCase().includes(query)
  )
  const cakeById = new Map(cakes.map(cake => [String(cake.id), cake]))
  const detail = allOrders.find(order => order.id === detailId)
  const canCancel = order => Boolean(result?.canCancel && order.status === 'pending')

  function refresh() {
    setResult(null)
    setReloadKey(key => key + 1)
  }

  async function confirmCancellation(id, reason) {
    try {
      const updated = await cancelOrder(id, reason)
      setResult(current => current && { ...current, orders: current.orders.map(order => order.id === updated.id ? updated : order) })
      setNotice(`Đã hủy đơn #${id}.`)
      setCancelling(null)
    } catch (error) {
      if (error.status === 409) refresh()
      throw error
    }
  }

  async function saveReview(orderId, draft) {
    const { cakeId } = await submitReview(orderId, draft)
    setResult(current => current && {
      ...current,
      orders: current.orders.map(order => ({ ...order, reviewableCakeIds: order.reviewableCakeIds?.filter(id => id !== cakeId) })),
    })
    setReviewOrder(null)
    setNotice('Cảm ơn bạn đã đánh giá bánh!')
  }

  function startCancellation(order) {
    setNotice('')
    setCancelling(order)
  }

  return (
    <>
      <ShopDialog title={<><OrderIcon name="bag" />Đơn hàng của tôi</>} className="customer-orders-dialog" onClose={onClose}>
        {!signedIn || result?.status === 401 ? (
          <div className="customer-order-empty">
            <span className="customer-order-emblem"><OrderIcon name="bag" /></span>
            <p>Đăng nhập để xem và quản lý các đơn bánh của bạn.</p>
            <button className="button button-primary" type="button" onClick={onSignIn}>Đăng nhập</button>
          </div>
        ) : (
          <>
            <p className="customer-orders-subtitle">Theo dõi và quản lý các đơn bánh của bạn.</p>
            <div className="customer-order-filters" aria-label="Lọc theo trạng thái">
              {orderFilters.map(([value, label]) => (
                <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
              ))}
            </div>
            <div className="customer-order-search">
              <label><span className="customer-order-search-label">Mã đơn</span>
                <input type="search" placeholder="Nhập mã đơn hàng" value={term} onChange={event => setTerm(event.target.value)} />
              </label>
              <button className="button button-outline" type="button" disabled={!result} onClick={refresh}>Làm mới</button>
            </div>
            {notice && <p className="customer-order-notice" role="status">{notice}</p>}
            {!result && <p className="customer-order-empty" role="status">Đang tải đơn hàng…</p>}
            {result?.error && <p className="form-error" role="alert">{result.error}</p>}
            {result?.orders && !orders.length && <p className="customer-order-empty" role="status">{allOrders.length ? 'Không tìm thấy đơn hàng phù hợp.' : 'Bạn chưa có đơn hàng nào.'}</p>}
            <div className="customer-order-list">
              {orders.map(order => {
                const [first, ...remaining] = order.items || []
                return (
                  <article className="customer-order-card" key={order.id} data-highlighted={order.id === highlightedOrderId}>
                    <div className="customer-order-card-heading">
                      <div><strong>Mã đơn #{order.id}</strong><small>Ngày đặt <OrderTime value={order.createdAt} /></small></div>
                      <OrderStatus status={order.status} />
                    </div>
                    {first && <div className="customer-order-card-products">
                      <OrderProduct item={first} cakes={cakeById} formatPrice={formatPrice} />
                      {remaining.length > 0 && <small>+ {remaining.length} món khác</small>}
                    </div>}
                    <div className="customer-order-card-total"><span>Tổng tiền</span><strong>{formatPrice(order.total)}</strong></div>
                    <div className="customer-order-actions">
                      <button className="button button-outline" type="button" onClick={() => setDetailId(order.id)}>Xem chi tiết</button>
                      {canCancel(order) && <button className="button customer-order-danger" type="button" onClick={() => startCancellation(order)}>Hủy đơn hàng</button>}
                      {order.status === 'completed' && <button className="button button-primary" type="button" onClick={() => {
                        const message = onReorder(order)
                        if (message) setNotice(message)
                      }}>Mua lại</button>}
                    </div>
                    {order.status === "completed" && order.reviewableCakeIds?.length > 0 && (
                      <button className="button button-primary customer-review-cta" type="button" onClick={() => { setNotice(""); setReviewOrder(order) }}>
                        <span aria-hidden="true">☆</span> Đánh giá sản phẩm
                      </button>
                    )}
                  </article>
                )
              })}
            </div>
            {result?.orders && !result.canCancel && orders.some(order => order.status === 'pending') &&
              <p className="customer-orders-subtitle">Tính năng hủy đơn sẽ được bật khi máy chủ hỗ trợ.</p>}
          </>
        )}
      </ShopDialog>
      {detail && <OrderDetails order={detail} cakes={cakeById} formatPrice={formatPrice} canCancel={canCancel(detail)}
        onCancel={startCancellation} onClose={() => setDetailId('')} />}
      {reviewOrder && <ReviewFormDialog order={reviewOrder} onSubmit={saveReview} onClose={() => setReviewOrder(null)} />}
      {cancelling && <CancelOrderDialog order={cancelling} onConfirm={confirmCancellation} onClose={() => setCancelling(null)} />}
    </>
  )
}
