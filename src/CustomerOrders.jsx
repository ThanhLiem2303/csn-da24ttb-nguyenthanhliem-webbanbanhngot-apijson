import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ShopDialog } from './ShopActions.jsx'
import { ReviewFormDialog } from './ProductReviews.jsx'
import { cancellationReasons, getOrderHistory, orderFilters, orderProgress, orderStatuses } from './orderFlow.js'
import { isRetiredCake } from './retiredCakes.js'
import { storeSupportUrl } from './storeContact.js'
import OrderReorder from './OrderReorder.jsx'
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
    pending: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
    confirmed: 'M8 5H5v16h14V5h-3m-8-2h8v4H8zM8 13l3 3 5-5',
    preparing: 'M7 14a4 4 0 1 1 .5-8 5 5 0 0 1 9 0 4 4 0 1 1 .5 8v6H7z',
    delivering: 'M2 5h13v12H2zM15 9h4l3 4v4h-7m-6 1a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm11 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    cancelled: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0ZM9 9l6 6m0-6-6 6',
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

function CopyOrderCode({ id }) {
  const [feedback, setFeedback] = useState('')
  return <span className="order-copy">
    <button type="button" className="button button-outline" onClick={async () => {
      try { await navigator.clipboard.writeText(id); setFeedback('Đã sao chép') }
      catch { setFeedback('Hãy chọn và sao chép mã hiển thị.') }
    }}>Sao chép mã</button>
    <small role="status">{feedback}</small>
  </span>
}

const isFinalOrder = status => status === 'completed' || status === 'cancelled'
const statusIcon = status => status === 'completed' ? 'check' : Object.hasOwn(orderStatuses, status) ? status : 'bag'

function OrderTotals({ order, formatPrice }) {
  return <dl className="customer-order-totals">
    {order.subtotal != null && <><dt>Tạm tính</dt><dd>{formatPrice(order.subtotal)}</dd></>}
    {Number(order.discount) > 0 && <>
      <dt>Giảm giá{order.couponCode && ` · ${order.couponCode}`}</dt><dd>−{formatPrice(order.discount)}</dd>
    </>}
    <dt>Tổng tiền</dt><dd>{formatPrice(order.total)}</dd>
  </dl>
}

function OrderDetails({ order, cakes, formatPrice, loading, error, onRefresh, onCancel, onReview, onReorder, onSignIn, onClose }) {
  if (!order) return <ShopDialog title="Chi tiết đơn hàng" className="customer-order-detail-dialog" onClose={onClose}>
    {loading && <p role="status">Đang tải chi tiết đơn hàng…</p>}
    {error && <p className="form-error" role="alert">{error.message}</p>}
    {error && (error.status === 401
      ? <button type="button" className="button button-primary" onClick={onSignIn}>Đăng nhập</button>
      : <button type="button" className="button button-outline" onClick={onRefresh}>Thử lại</button>)}
  </ShopDialog>
  const entries = getOrderHistory(order)
  const history = new Map(entries.map(entry => [entry.status, entry.at]))
  const steps = order.status === 'cancelled'
    ? [...orderProgress.filter(status => status === 'pending' || history.has(status)), 'cancelled'] : orderProgress
  const cancellation = cancellationReasons[order.cancellationReason] || order.cancellationReason
  const reviewed = new Set(order.reviewedCakeIds || [])
  const reviewable = new Set(order.reviewableCakeIds || [])
  return (
    <ShopDialog title="Chi tiết đơn hàng" className="customer-order-detail-dialog" onClose={onClose}>
      <div className="customer-order-detail-heading">
        <div><strong>#{order.id}</strong><small>Ngày đặt <OrderTime value={order.createdAt} withTime /></small></div>
        <CopyOrderCode id={order.id} />
      </div>
      <div className="order-status-banner" data-status={order.status}>
        <span className="customer-order-emblem"><OrderIcon name={statusIcon(order.status)} /></span>
        <div><OrderStatus status={order.status} /><p>{orderStatuses[order.status]?.description}</p>
          {cancellation && order.status === 'cancelled' && <p>Lý do hủy · {cancellation}</p>}
        </div>
        <button type="button" className="button button-outline" disabled={loading} onClick={onRefresh}>{loading ? 'Đang cập nhật…' : 'Làm mới trạng thái'}</button>
      </div>
      {error && <p className="form-error" role="alert">{error.message}</p>}
      <section className="order-journey">
        <h3>Hành trình đơn hàng</h3>
        <ol>
          {steps.map(status => {
            const current = status === order.status
            const recorded = history.has(status)
            return <li key={status} data-reached={recorded} aria-current={current ? 'step' : undefined} data-status={status}>
              <span className="order-journey-icon"><OrderIcon name={statusIcon(status)} />
                {recorded && !current && <span className="order-journey-done" aria-label="Đã ghi nhận">✓</span>}</span>
              <div><strong>{orderStatuses[status].label}</strong>
                {recorded && <small><OrderTime value={history.get(status)} withTime /></small>}</div>
            </li>
          })}
        </ol>
      </section>
      <details className="order-update-history" open>
        <summary>Lịch sử cập nhật đơn hàng</summary>
        {entries.length ? <ol>{entries.map(event => <li key={event.status}>
          <OrderIcon name={statusIcon(event.status)} />
          <div><strong>{orderStatuses[event.status].label}</strong><small><OrderTime value={event.at} withTime /></small>
            {event.note && <p>{event.note}</p>}</div>
        </li>)}</ol> : <p>Đơn hàng này chưa có mốc cập nhật được lưu.</p>}
      </details>
      <div className="order-detail-columns">
        <section className="order-detail-block"><h3>Sản phẩm đã đặt</h3>
          <div className="customer-order-detail-items">
            {order.items?.map((item, index) => <div key={index}>
              <OrderProduct item={item} cakes={cakes} formatPrice={formatPrice} />
              {reviewed.has(String(item.cakeId)) && <small className="order-review-label">Đã đánh giá</small>}
              {reviewable.has(String(item.cakeId)) && <small className="order-review-label">Chưa đánh giá</small>}
            </div>)}
          </div>
        </section>
        <section className="order-detail-block"><h3>Thông tin đơn hàng</h3>
          <OrderTotals order={order} formatPrice={formatPrice} />
          {order.customer && <div className="order-contact-info"><strong>Khách hàng</strong>
            <span>{order.customer.name}</span><small>{order.customer.email}</small></div>}
        </section>
      </div>
      <div className="customer-order-actions">
        <button type="button" className="button button-outline" onClick={onClose}>Quay lại</button>
        <a className="button button-outline" href={storeSupportUrl} target={storeSupportUrl.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">Liên hệ cửa hàng</a>
        <button type="button" className="button button-outline" onClick={() => window.print()}>In / lưu PDF</button>
        {order.canCancel && <button type="button" className="button customer-order-danger" onClick={() => onCancel(order)}>Hủy đơn hàng</button>}
        {isFinalOrder(order.status) && <button type="button" className="button button-primary" onClick={() => onReorder(order)}>Mua lại</button>}
        {reviewable.size > 0 && <button type="button" className="button button-primary" onClick={() => onReview(order)}>Đánh giá sản phẩm</button>}
      </div>
      {createPortal(<article className="order-print-sheet">
        <h1>Góc Ngọt Bakery · Phiếu thông tin đơn hàng</h1>
        <p>#{order.id} · <OrderTime value={order.createdAt} withTime /> · {orderStatuses[order.status]?.label}</p>
        <table><thead><tr><th>Sản phẩm</th><th>Số lượng</th><th>Đơn giá</th></tr></thead><tbody>
          {order.items?.map((item, index) => <tr key={index}><td>{item.name}</td><td>{item.quantity}</td>
            <td>{item.price == null ? '—' : formatPrice(item.price)}</td></tr>)}
        </tbody></table>
        <OrderTotals order={order} formatPrice={formatPrice} />
      </article>, document.body)}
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

function useTrackedOrder(id, signedIn, loadOrder, onLoaded) {
  const [result, setResult] = useState(null)
  const pending = useRef(null)
  const refresh = useCallback(async () => {
    if (!id || !signedIn || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setResult(current => ({ id, order: current?.id === id ? current.order : null, loading: true }))
    try {
      const order = await loadOrder(id, controller.signal)
      if (!controller.signal.aborted) {
        setResult({ id, order, loading: false })
        onLoaded(order)
      }
    } catch (error) {
      if (!controller.signal.aborted) setResult(current => ({ id, loading: false,
        error: { status: error.status, message: error.status ? error.message : 'Chưa kết nối được máy chủ đơn hàng. Vui lòng thử lại.' },
        order: error.status === 401 || error.status === 404 ? null : current?.order }))
    } finally {
      if (pending.current === controller) pending.current = null
    }
  }, [id, signedIn, loadOrder, onLoaded])

  useEffect(() => {
    if (!id || !signedIn) return
    const timer = window.setTimeout(() => void refresh(), 0)
    return () => {
      window.clearTimeout(timer)
      pending.current?.abort()
      pending.current = null
    }
  }, [id, signedIn, refresh])

  const tracked = signedIn && result?.id === id ? result : null
  const activeStatus = tracked?.order?.status
  useEffect(() => {
    if (!activeStatus || isFinalOrder(activeStatus)) return
    const interval = window.setInterval(() => { if (!document.hidden) void refresh() }, 20000)
    return () => window.clearInterval(interval)
  }, [activeStatus, refresh])

  function applyOrder(order) {
    pending.current?.abort()
    pending.current = null
    setResult(current => current?.id === id && current.order?.id === order.id
      ? { id, order: { ...current.order, ...order, canCancel: order.status === 'pending' } } : current)
  }

  return { tracked, refresh, applyOrder }
}

function OrderLookup({ signedIn, tracked, detailId, onLookup, onSignIn, onViewHistory, onClose }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const searching = Boolean(detailId && (!tracked || tracked.loading))
  function submit(event) {
    event.preventDefault()
    const id = code.trim().replace(/^#/, '')
    if (!/^[\w-]{1,100}$/.test(id)) {
      setError('Nhập mã đầy đủ trong Đơn hàng của tôi hoặc thông báo đặt hàng.')
      return
    }
    setError('')
    onLookup(id)
  }
  return (
    <ShopDialog title="Hành trình đơn hàng" className="order-lookup-dialog" onClose={onClose}>
      <div className="order-lookup-intro">
        <svg viewBox="0 0 148 100" aria-hidden="true">
          <ellipse cx="74" cy="88" rx="50" ry="6" fill="#ead7db" />
          <path d="M74 25c-34-9-22-37-7-15l7 15c34-9 22-37 7-15l-7 15" fill="#d98da9" stroke="#a13d60" strokeWidth="2" />
          <rect x="39" y="36" width="70" height="47" rx="6" fill="#f4d6e1" stroke="#a13d60" strokeWidth="2" />
          <path d="m34 41 12-16h56l12 16H34Z" fill="#faedf2" stroke="#a13d60" strokeWidth="2" />
          <path d="M68 25h12v58H68z" fill="#b54d73" />
          <circle cx="111" cy="70" r="15" fill="#fffaf7" stroke="#a13d60" strokeWidth="2" />
          <path d="m104 70 5 5 8-9" fill="none" stroke="#a13d60" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <strong>Theo dõi từng khoảnh khắc ngọt ngào</strong>
        <p>Dùng mã đầy đủ từ thông báo đặt hàng hoặc mục Đơn hàng của tôi.</p>
      </div>
      <form className="order-lookup-form" onSubmit={submit}>
        <label>Mã đơn hàng<input value={code} onChange={event => { setCode(event.target.value); setError('') }}
          placeholder="Nhập mã đơn hàng của bạn" autoCapitalize="none" spellCheck={false} maxLength={101} disabled={!signedIn} required /></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        {tracked?.error && !tracked.order && <p role="alert" className="form-error">
          {tracked.error.status === 404 ? 'Không tìm thấy đơn hàng trong tài khoản của bạn.' : tracked.error.message}
        </p>}
        {!signedIn || tracked?.error?.status === 401 ? <>
          <p>Đăng nhập bằng tài khoản đã đặt bánh để tra cứu.</p>
          <button type="button" className="button button-primary" onClick={onSignIn}>Đăng nhập</button>
        </> : <>
          <button type="submit" className="button button-primary" disabled={searching}>{searching ? 'Đang tra cứu…' : 'Tra cứu đơn hàng'}</button>
          <button type="button" className="button button-outline" onClick={onViewHistory}>Đơn hàng của tôi</button>
        </>}
      </form>
    </ShopDialog>
  )
}

export function CustomerOrders({
  mode, signedIn, loadOrders, loadOrder, loadCatalog, cart, cancelOrder, submitReview, cakes, formatPrice,
  highlightedOrderId, onReorder, onViewHistory, onSignIn, onClose,
}) {
  const [result, setResult] = useState(null)
  const [filter, setFilter] = useState('all')
  const [term, setTerm] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [detailId, setDetailId] = useState(highlightedOrderId || '')
  const [cancelling, setCancelling] = useState(null)
  const [reviewOrder, setReviewOrder] = useState(null)
  const [reorder, setReorder] = useState(null)
  const [notice, setNotice] = useState('')
  const [limit, setLimit] = useState(6)
  const updateListOrder = useCallback(order => {
    if (mode !== 'history') return
    setResult(current => current?.orders ? {
      ...current, orders: current.orders.map(previous => previous.id === order.id ? order : previous),
    } : current)
  }, [mode])
  const { tracked, refresh: refreshDetail, applyOrder } = useTrackedOrder(detailId, signedIn, loadOrder, updateListOrder)

  useEffect(() => {
    if (!signedIn || mode !== 'history') return
    const controller = new AbortController()
    loadOrders(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult(data)
    }).catch(error => {
      if (!controller.signal.aborted) setResult({
        error: error.status ? error.message : 'Chưa tải được đơn hàng. Kiểm tra kết nối rồi thử lại.',
        status: error.status,
      })
    })
    return () => controller.abort()
  }, [signedIn, loadOrders, reloadKey, mode])

  const allOrders = result?.orders || []
  const query = term.trim().replace(/^#/, '').toLowerCase()
  const orders = allOrders.filter(order =>
    (filter === 'all' || filter === order.status) &&
    (String(order.id).toLowerCase().includes(query) || order.items?.some(item => item.name?.toLowerCase().includes(query)))
  )
  const cakeById = new Map(cakes.map(cake => [String(cake.id), cake]))
  const detail = tracked?.order
  const canCancel = order => Boolean(result?.canCancel && order.status === 'pending')

  function refresh() {
    setResult(null)
    setReloadKey(key => key + 1)
  }

  async function confirmCancellation(id, reason) {
    try {
      const updated = await cancelOrder(id, reason)
      applyOrder(updated)
      setResult(current => current?.orders ? { ...current, orders: current.orders.map(order => order.id === updated.id ? { ...order, ...updated } : order) } : current)
      setNotice(`Đã hủy đơn #${id}.`)
      setCancelling(null)
    } catch (error) {
      if (error.status === 409) { refresh(); void refreshDetail() }
      throw error
    }
  }

  async function saveReview(orderId, draft) {
    await submitReview(orderId, draft)
    setReloadKey(key => key + 1)
    void refreshDetail()
    setReviewOrder(null)
    setNotice('Cảm ơn bạn đã đánh giá bánh!')
  }

  function startCancellation(order) {
    setNotice('')
    setCancelling(order)
  }

  return (
    <>
      {mode === 'lookup' && <OrderLookup signedIn={signedIn} tracked={tracked} detailId={detailId}
        onLookup={id => id === detailId ? void refreshDetail() : setDetailId(id)} onViewHistory={() => onViewHistory()}
        onSignIn={onSignIn} onClose={onClose} />}
      {mode === 'history' && <ShopDialog title={<><OrderIcon name="bag" />Đơn hàng của tôi</>} className="customer-orders-dialog" onClose={onClose}>
        {!signedIn || result?.status === 401 ? (
          <div className="customer-order-empty">
            <span className="customer-order-emblem"><OrderIcon name="bag" /></span>
            <p>Đăng nhập để xem và quản lý các đơn bánh của bạn.</p>
            <button className="button button-primary" type="button" onClick={onSignIn}>Đăng nhập</button>
          </div>
        ) : (
          <>
            <p className="customer-orders-subtitle">Theo dõi và quản lý các đơn bánh của bạn.</p>
            {result?.orders && <dl className="order-history-metrics">
              <div><dt>Tổng đơn hàng</dt><dd>{allOrders.length}</dd></div>
              <div><dt>Đang xử lý</dt><dd>{allOrders.filter(order => orderProgress.includes(order.status) && !isFinalOrder(order.status)).length}</dd></div>
              <div><dt>Hoàn thành</dt><dd>{allOrders.filter(order => order.status === 'completed').length}</dd></div>
            </dl>}
            <div className="customer-order-filters" aria-label="Lọc theo trạng thái">
              {orderFilters.map(([value, label]) => (
                <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setLimit(6) }}>{label}</button>
              ))}
            </div>
            <div className="customer-order-search">
              <label><span className="customer-order-search-label">Tìm đơn hàng</span>
                <input type="search" placeholder="Nhập mã đơn hoặc tên bánh" value={term} onChange={event => { setTerm(event.target.value); setLimit(6) }} />
              </label>
              <button className="button button-outline" type="button" disabled={!result} onClick={refresh}>Làm mới</button>
            </div>
            {notice && <p className="customer-order-notice" role="status">{notice}</p>}
            {!result && <p className="customer-order-empty" role="status">Đang tải đơn hàng…</p>}
            {result?.error && <p className="form-error" role="alert">{result.error}</p>}
            {result?.orders && !orders.length && <p className="customer-order-empty" role="status">{allOrders.length ? 'Không tìm thấy đơn hàng phù hợp.' : 'Bạn chưa có đơn hàng nào.'}</p>}
            <div className="customer-order-list">
              {orders.slice(0, limit).map(order => {
                const [first, ...remaining] = order.items || []
                return (
                  <article className="customer-order-card" key={order.id} data-highlighted={order.id === highlightedOrderId}>
                    <div className="customer-order-card-heading">
                      <div><strong>Mã đơn #{order.id}</strong><small>Ngày đặt <OrderTime value={order.createdAt} /></small></div>
                      <OrderStatus status={order.status} />
                    </div>
                    {first && <div className="customer-order-card-products">
                      <OrderProduct item={first} cakes={cakeById} formatPrice={formatPrice} />
                      {remaining.length > 0 && <small>+ {remaining.length} món khác · Tổng {order.items.reduce((count, item) => count + Number(item.quantity), 0)} chiếc</small>}
                    </div>}
                    <div className="customer-order-card-total"><span>Tổng tiền</span><strong>{formatPrice(order.total)}</strong></div>
                    <div className="customer-order-actions">
                      <button className="button button-outline" type="button" onClick={() => setDetailId(order.id)}>Xem chi tiết</button>
                      <CopyOrderCode id={order.id} />
                      {canCancel(order) && <button className="button customer-order-danger" type="button" onClick={() => startCancellation(order)}>Hủy đơn hàng</button>}
                      {isFinalOrder(order.status) && <button className="button button-primary" type="button" onClick={() => setReorder(order)}>Mua lại</button>}
                    </div>
                    {order.status === "completed" && order.reviewableCakeIds?.length > 0 && (
                      <button className="button button-primary customer-review-cta" type="button" onClick={() => { setNotice(""); setReviewOrder(order) }}>
                        Đánh giá sản phẩm
                      </button>
                    )}
                  </article>
                )
              })}
            </div>
            {orders.length > limit && <button type="button" className="button button-outline" onClick={() => setLimit(value => value + 6)}>Tải thêm đơn hàng</button>}
            {result?.orders && !result.canCancel && orders.some(order => order.status === 'pending') &&
              <p className="customer-orders-subtitle">Tính năng hủy đơn sẽ được bật khi máy chủ hỗ trợ.</p>}
          </>
        )}
      </ShopDialog>}
      {signedIn && detailId && (mode !== 'lookup' || detail) && <OrderDetails order={detail} cakes={cakeById} formatPrice={formatPrice}
        loading={!tracked || tracked.loading} error={tracked?.error} onRefresh={refreshDetail} onSignIn={onSignIn}
        onReview={setReviewOrder} onReorder={setReorder} onCancel={startCancellation}
        onClose={mode === 'order-detail' ? onClose : () => setDetailId('')} />}
      {reviewOrder && <ReviewFormDialog order={reviewOrder} onSubmit={saveReview} onClose={() => setReviewOrder(null)} />}
      {cancelling && <CancelOrderDialog order={cancelling} onConfirm={confirmCancellation} onClose={() => setCancelling(null)} />}
      {reorder && <OrderReorder order={reorder} cart={cart} loadCatalog={loadCatalog} formatPrice={formatPrice}
        onAdd={onReorder} onClose={() => setReorder(null)} />}
    </>
  )
}
