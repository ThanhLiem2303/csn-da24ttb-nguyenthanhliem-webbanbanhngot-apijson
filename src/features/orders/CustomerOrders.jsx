import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ShopDialog } from '../../components/shop-actions/ShopActions.jsx'
import { ReviewFormDialog } from '../reviews/ProductReviews.jsx'
import { cancellationReasons, getOrderHistory, orderFilters, orderProgress, orderStatuses } from '../../orderFlow.js'
import { isRetiredCake } from '../../retiredCakes.js'
import { getCakeLimit, getCartQuantity } from '../../inventory.js'
import { storeSupportUrl } from '../../components/Footer/storeContact.js'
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
    star: 'm12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
    copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
    search: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5 0 5 4',
    refresh: 'M20 4v6h-6m6 0a8 8 0 1 0 .5 5',
    close: 'm6 6 12 12M18 6 6 18',
  }
  return (
    <svg className="customer-order-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

export function CustomerAccountMenu({ user, onProfile, onOrders, onCustomRequests, onFavorites, onSignOut }) {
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
        {onCustomRequests && <button type="button" onClick={() => choose(onCustomRequests)}><OrderIcon name="bag" />Bánh đặt riêng của tôi</button>}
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

function OrderProduct({ item, cakes, formatPrice, reviewStatus, showLineTotal = false, compact = false, summary }) {
  const image = !isRetiredCake(item.cakeId) && (item.imageUrl || cakes.get(String(item.cakeId))?.imageUrl)
  return (
    <div className="customer-order-product">
      <span className="customer-order-thumb">
        {image ? <img src={image} alt="" loading="lazy" /> : <OrderIcon name="bag" />}
      </span>
      <div>
        <strong>{item.name}</strong>
        {compact ? <small>{item.quantity} chiếc{item.price != null && ` · ${formatPrice(item.price)}/chiếc`}</small> : <>
          <small>Số lượng {item.quantity}</small>
          {item.price != null && <small className="customer-order-unit-price">{formatPrice(item.price)}/chiếc</small>}
          {item.note && <small>Ghi chú: {item.note}</small>}
        </>}
        {summary && <small>{summary}</small>}
        {reviewStatus && <small className="order-review-label" data-reviewed={reviewStatus === 'reviewed'}>
          <OrderIcon name={reviewStatus === 'reviewed' ? 'check' : 'star'} />
          {reviewStatus === 'reviewed' ? 'Đã đánh giá' : 'Chưa đánh giá'}
        </small>}
      </div>
      {showLineTotal && item.price != null && <strong className="order-line-total">{formatPrice(item.price * item.quantity)}</strong>}
    </div>
  )
}

function CopyOrderCode({ id, compact = false }) {
  const [feedback, setFeedback] = useState('')
  return <span className="order-copy">
    <button type="button" className={compact ? 'order-icon-button' : 'button button-outline'}
      title="Sao chép mã đơn hàng" aria-label="Sao chép mã đơn hàng" onClick={async () => {
      try { await navigator.clipboard.writeText(id); setFeedback('Đã sao chép mã đơn hàng') }
      catch { setFeedback('Hãy chọn và sao chép mã hiển thị.') }
    }}>{compact ? <OrderIcon name="copy" /> : 'Sao chép mã'}</button>
    <small role="status">{feedback}</small>
  </span>
}

const isFinalOrder = status => status === 'completed' || status === 'cancelled'
const isProcessingOrder = order => orderProgress.includes(order.status) && !isFinalOrder(order.status)
const orderPageSize = 5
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
  const newestEntries = [...entries].reverse()
  const history = new Map(entries.map(entry => [entry.status, entry.at]))
  const steps = order.status === 'cancelled'
    ? [...orderProgress.filter(status => status === 'pending' || history.has(status)), 'cancelled'] : orderProgress
  const currentStep = steps.indexOf(order.status)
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
          {steps.map((status, index) => {
            const current = status === order.status
            const recorded = history.has(status)
            return <li key={status} data-reached={recorded} data-progressed={index < currentStep}
              aria-current={current ? 'step' : undefined} data-status={status}>
              <span className="order-journey-icon"><OrderIcon name={statusIcon(status)} />
                {recorded && !current && <span className="order-journey-done" aria-label="Đã ghi nhận">✓</span>}</span>
              <div><strong>{orderStatuses[status].label}</strong>
                {recorded && <small><OrderTime value={history.get(status)} withTime /></small>}</div>
            </li>
          })}
        </ol>
      </section>
      <details className="order-update-history">
        <summary>Lịch sử cập nhật đơn hàng</summary>
        {entries.length ? <ol reversed>{newestEntries.map((event, index) => <li key={event.status} data-latest={index === 0}>
          <span className="order-event-icon"><OrderIcon name={statusIcon(event.status)} /></span>
          <div className="order-event-copy">
            <div className="order-event-heading"><strong>{orderStatuses[event.status].label}</strong>
              {index === 0 && <span>Mới nhất</span>}</div>
            <p>{orderStatuses[event.status].description}</p>
            <small><OrderTime value={event.at} withTime /></small>
            {event.note && <p>{event.note}</p>}</div>
        </li>)}</ol> : <p>Đơn hàng này chưa có mốc cập nhật được lưu.</p>}
      </details>
      <div className="order-detail-columns">
        <section className="order-detail-block"><h3>Sản phẩm đã đặt</h3>
          <div className="customer-order-detail-items">
            {order.items?.map((item, index) => {
              const id = String(item.cakeId)
              return <OrderProduct key={index} item={item} cakes={cakes} formatPrice={formatPrice} showLineTotal
                reviewStatus={reviewed.has(id) ? 'reviewed' : reviewable.has(id) ? 'eligible' : undefined} />
            })}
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
  highlightedOrderId, onReorder, onViewHistory, onExplore, onSignIn, onClose,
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
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const historyViewport = useRef(null)
  const historyScroll = useRef(0)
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
  const query = term.trim().replace(/^#/, '').trim().toLowerCase()
  const orders = allOrders.filter(order =>
    (filter === 'all' || (filter === 'processing' ? isProcessingOrder(order) : filter === order.status)) &&
    (String(order.id).toLowerCase().includes(query) || order.items?.some(item => item.name?.toLowerCase().includes(query)))
  ).sort((a, b) => {
    const newest = (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
    if (sort === 'oldest') return -newest
    if (sort === 'highest') return Number(b.total) - Number(a.total) || newest
    if (sort === 'lowest') return Number(a.total) - Number(b.total) || newest
    return newest
  })
  const pageCount = Math.max(1, Math.ceil(orders.length / orderPageSize))
  const currentPage = Math.min(page, pageCount)
  const stats = [
    ['all', 'Tổng đơn', 'bag', allOrders.length],
    ['processing', 'Đang xử lý', 'pending', allOrders.filter(isProcessingOrder).length],
    ['completed', 'Hoàn thành', 'check', allOrders.filter(order => order.status === 'completed').length],
    ['cancelled', 'Đã hủy', 'cancelled', allOrders.filter(order => order.status === 'cancelled').length],
  ]
  const cakeById = new Map(cakes.map(cake => [String(cake.id), cake]))
  const detail = tracked?.order
  const canCancel = order => Boolean(result?.canCancel && order.status === 'pending')
  const hasSecondaryAction = Boolean(reviewOrder || cancelling || reorder)
  const showHistory = mode === 'history' && !detailId && !hasSecondaryAction

  useEffect(() => {
    if (!showHistory) return
    const scrollTop = historyScroll.current
    const frame = requestAnimationFrame(() => {
      if (historyViewport.current) historyViewport.current.scrollTop = scrollTop
    })
    return () => cancelAnimationFrame(frame)
  }, [showHistory])

  function changePage(next) {
    setPage(next)
    historyScroll.current = 0
    if (historyViewport.current) historyViewport.current.scrollTop = 0
  }

  function chooseFilter(value) {
    setFilter(value)
    changePage(1)
  }

  function canReorder(order) {
    return isFinalOrder(order.status) && order.items?.some(item => {
      if (isRetiredCake(item.cakeId)) return false
      if (order.status === 'completed' || !cakes.length) return true
      const cake = cakeById.get(String(item.cakeId))
      return cake && getCakeLimit(cake) > getCartQuantity(cart, item.cakeId)
    })
  }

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
      {showHistory && <ShopDialog title={<><OrderIcon name="bag" />Đơn hàng của tôi</>} className="customer-orders-dialog" onClose={onClose}>
        {!signedIn || result?.status === 401 ? (
          <div className="customer-order-empty">
            <span className="customer-order-emblem"><OrderIcon name="bag" /></span>
            <p>Đăng nhập để xem và quản lý các đơn bánh của bạn.</p>
            <button className="button button-primary" type="button" onClick={onSignIn}>Đăng nhập</button>
          </div>
        ) : <>
          <div className="order-history-viewport" ref={historyViewport} onScroll={event => { historyScroll.current = event.currentTarget.scrollTop }}>
            <div className="order-history-controls">
              <p className="customer-orders-subtitle">Theo dõi và quản lý các đơn bánh của bạn.</p>
              {result?.orders && <div className="order-history-metrics" role="group" aria-label="Thống kê đơn hàng">
                {stats.map(([value, label, icon, count]) => (
                  <button type="button" key={value} aria-pressed={filter === value} onClick={() => chooseFilter(value)}>
                    <strong>{count}</strong><OrderIcon name={icon} /><span>{label}</span>
                  </button>
                ))}
              </div>}
              <div className="customer-order-filters" role="group" aria-label="Lọc theo trạng thái">
                {orderFilters.map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={filter === value} onClick={() => chooseFilter(value)}>{label}</button>
                ))}
              </div>
              <div className="customer-order-search">
                <div className="order-search-field">
                  <OrderIcon name="search" />
                  <input type="search" aria-label="Tìm đơn hàng" placeholder="Tìm mã đơn hoặc tên bánh..." value={term}
                    onChange={event => { setTerm(event.target.value); changePage(1) }} />
                  {term && <button className="order-icon-button" type="button" title="Xóa từ khóa" aria-label="Xóa từ khóa"
                    onClick={() => { setTerm(''); changePage(1) }}><OrderIcon name="close" /></button>}
                </div>
                <label className="order-sort">
                  <span className="customer-order-search-label">Sắp xếp đơn hàng</span>
                  <select value={sort} onChange={event => { setSort(event.target.value); changePage(1) }}>
                    <option value="newest">Mới nhất</option>
                    <option value="oldest">Cũ nhất</option>
                    <option value="highest">Giá trị cao nhất</option>
                    <option value="lowest">Giá trị thấp nhất</option>
                  </select>
                </label>
                <button className="order-icon-button" type="button" disabled={!result} title="Làm mới đơn hàng"
                  aria-label="Làm mới đơn hàng" onClick={refresh}><OrderIcon name="refresh" /></button>
              </div>
              {result?.orders && <p className="order-history-count" role="status">{orders.length} đơn hàng</p>}
            </div>
            <div className="order-history-results">
              {notice && <p className="customer-order-notice" role="status">{notice}</p>}
              {!result && <div className="order-history-skeleton" role="status" aria-label="Đang tải đơn hàng">
                {[1, 2, 3].map(index => <div key={index} aria-hidden="true"><i /><span /><span /></div>)}
              </div>}
              {result?.error && <div className="customer-order-empty" role="alert">
                <strong>Chưa thể tải đơn hàng.</strong><p>Vui lòng kiểm tra kết nối và thử lại.</p>
                <button className="button button-primary" type="button" onClick={refresh}>Thử lại</button>
              </div>}
              {result?.orders && !orders.length && <div className="customer-order-empty">
                <span className="customer-order-emblem"><OrderIcon name={allOrders.length ? 'search' : 'bag'} /></span>
                {allOrders.length ? <>
                  <strong>Không tìm thấy đơn hàng.</strong><p>Hãy thử thay đổi từ khóa hoặc trạng thái đơn hàng.</p>
                  <button className="button button-outline" type="button" onClick={() => { setTerm(''); chooseFilter('all') }}>Xóa bộ lọc</button>
                </> : <>
                  <strong>Bạn chưa có đơn hàng.</strong><p>Khám phá thực đơn và lựa chọn chiếc bánh yêu thích của bạn.</p>
                  <button className="button button-primary" type="button" onClick={onExplore}>Khám phá thực đơn</button>
                </>}
              </div>}
              <div className="customer-order-list">
                {orders.slice((currentPage - 1) * orderPageSize, currentPage * orderPageSize).map(order => {
                  const [first, ...remaining] = order.items || []
                  const reviewable = order.status === 'completed' && order.reviewableCakeIds?.length > 0
                  const reviewed = order.status === 'completed' && first && order.items.every(item =>
                    order.reviewedCakeIds?.includes(String(item.cakeId)))
                  const reorderable = canReorder(order)
                  return (
                    <article className="customer-order-card" key={order.id} data-highlighted={order.id === highlightedOrderId}>
                      <div className="customer-order-card-heading">
                        <div>
                          <span className="compact-order-code"><strong>#{order.id}</strong><CopyOrderCode id={order.id} compact /></span>
                          <small>Ngày đặt <OrderTime value={order.createdAt} /></small>
                        </div>
                        <OrderStatus status={order.status} />
                      </div>
                      {first && <div className="customer-order-card-products">
                        <OrderProduct item={first} cakes={cakeById} formatPrice={formatPrice} compact
                          summary={remaining.length > 0 ? `+ ${remaining.length} món khác · Tổng ${order.items.reduce((count, item) => count + Number(item.quantity), 0)} chiếc` : undefined} />
                      </div>}
                      <div className="compact-order-footer">
                        <div className="customer-order-card-total"><span>Tổng tiền</span><strong>{formatPrice(order.total)}</strong></div>
                        <div className="customer-order-actions">
                          {reviewed && <small className="order-review-label" data-reviewed="true"><OrderIcon name="check" />Đã đánh giá</small>}
                          <button className={`button ${reorderable ? 'button-outline' : 'button-primary'}`} type="button" onClick={() => setDetailId(order.id)}>
                            {isProcessingOrder(order) && order.status !== 'pending' ? 'Theo dõi đơn hàng' : 'Xem chi tiết'}
                          </button>
                          {canCancel(order) && <button className="button customer-order-danger" type="button" onClick={() => startCancellation(order)}>Hủy đơn</button>}
                          {reviewable && <button className="button button-outline" type="button" onClick={() => { setNotice(''); setReviewOrder(order) }}>
                            <OrderIcon name="star" /> Đánh giá
                          </button>}
                          {reorderable && <button className="button button-primary" type="button" onClick={() => setReorder(order)}>Mua lại</button>}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          </div>
          {pageCount > 1 && <nav className="order-history-pages" aria-label="Phân trang đơn hàng">
            <button className="button button-outline" type="button" disabled={currentPage === 1}
              onClick={() => changePage(currentPage - 1)}>Trang trước</button>
            <span aria-live="polite">Trang {currentPage}/{pageCount}</span>
            <button className="button button-outline" type="button" disabled={currentPage === pageCount}
              onClick={() => changePage(currentPage + 1)}>Trang sau</button>
          </nav>}
        </>}
      </ShopDialog>}

      {signedIn && detailId && !hasSecondaryAction && (mode !== 'lookup' || detail) && <OrderDetails order={detail} cakes={cakeById} formatPrice={formatPrice}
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
