import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { OrderStatus } from '../orders/CustomerOrders.jsx'
import { vietnamToday } from '../../shopOffers.js'
import './NotificationCenter.css'

const customerFilters = [
  ['all', 'Tất cả', 'Chưa có thông báo nào.'],
  ['unread', 'Chưa đọc', 'Bạn đã đọc hết thông báo.'],
  ['order', 'Đơn hàng', 'Chưa có thông báo đơn hàng.'],
  ['offer', 'Ưu đãi', 'Chưa có thông báo ưu đãi.'],
]
const adminFilters = [
  ...customerFilters.slice(0, 3),
  ['stock', 'Kho hàng', 'Chưa có cảnh báo kho hàng.'],
  ['review', 'Đánh giá', 'Chưa có thông báo đánh giá.'],
]

const iconPaths = {
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9M10 21h4',
  order: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9M8 5.25l8 4.5',
  truck: 'M1 5h14v12H1zM15 9h4l4 4v4h-8M7 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0ZM21 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  offer: 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8H8a2.5 2.5 0 1 1 2.4-3.2L12 8Zm0 0h4a2.5 2.5 0 1 0-2.4-3.2L12 8Z',
  review: 'm12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  checks: 'm2 12 4 4L16 6m-5 10 2 2L23 8',
  bag: 'M5 8h14l2 13H3L5 8ZM9 9V6a3 3 0 0 1 6 0v3',
  'package-check': 'M12 22 3 17V7l9-5 9 5v6M3 7l9 5 9-5M12 12v10M7.5 4.5l9 5M15 17l2 2 5-5',
  chef: 'M7 14a4 4 0 1 1 .4-7.9 5 5 0 0 1 9.2 0A4 4 0 1 1 17 14v6H7v-6Zm0 3h10',
  complete: 'M22 12a10 10 0 1 1-5-8.7M8 12l3 3 9-9',
  cancel: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9l6 6m0-6-6 6',
  heart: 'M12 21 3.6 12.7a5.3 5.3 0 0 1 7.5-7.5l.9.9.9-.9a5.3 5.3 0 0 1 7.5 7.5L12 21Z',
  manage: 'M4 5h16v14H4zM8 9h8m-8 4h8m-8 3h4',
  send: 'm3 10 18-7-7 18-3-8-8-3Zm8 3 10-10',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  search: 'M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
}

export function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconPaths[name]} /></svg>
}

const relativeTime = new Intl.RelativeTimeFormat('vi', { numeric: 'always' })
const fullTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
const clockTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })

function timeLabel(date) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60000))
  if (!minutes) return 'Vừa xong'
  if (minutes < 60) return relativeTime.format(-minutes, 'minute')
  if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour')
  if (minutes < 10080) return relativeTime.format(-Math.floor(minutes / 1440), 'day')
  return fullTime.format(new Date(date))
}

function displayMessage(item) {
  const orderId = item.orderId || (item.target?.section === 'orders' && item.target.id)
  if (!orderId || orderId.length <= 12) return item.message
  return item.message.replace('#' + orderId, '#' + orderId.slice(0, 6) + '…' + orderId.slice(-4))
}

function groupNotifications(items) {
  const now = Date.now()
  const today = vietnamToday(now)
  const yesterday = vietnamToday(now - 86400000)
  const groups = [
    { title: 'Hôm nay', items: [] },
    { title: 'Hôm qua', showClock: true, items: [] },
    { title: 'Trước đó', items: [] },
  ]
  for (const item of items) {
    const day = vietnamToday(Date.parse(item.createdAt))
    groups[day === today ? 0 : day === yesterday ? 1 : 2].items.push(item)
  }
  return groups.filter(group => group.items.length)
}

function NotificationToast({ item, onClose }) {
  return createPortal(
    <div className="notification-toast-region">
      <div role="status" aria-live="polite">
        {item && <div className="notification-toast">
          <span className="notification-icon" data-icon={item.icon}><Icon name={item.icon} /></span>
          <div className="notification-toast-copy">
            <strong>{item.title}</strong>
            <span>{displayMessage(item)}</span>
            <time dateTime={item.createdAt}>{timeLabel(item.createdAt)}</time>
          </div>
          <button type="button" className="notification-close" onClick={onClose} aria-label="Đóng thông báo nổi">×</button>
        </div>}
      </div>
    </div>,
    document.body,
  )
}

function NotificationPanel({ button, id, title, subtitle, onClose, children }) {
  const panel = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const element = panel.current
    const anchor = button.current
    const mobile = window.matchMedia('(max-width: 600px)')
    const dismiss = () => {
      if (element.hasAttribute('popover')) element.hidePopover()
      if (element.open) element.close()
      element.removeAttribute('popover')
    }
    const position = () => {
      if (mobile.matches) return
      const rect = anchor.getBoundingClientRect()
      const viewportWidth = document.documentElement.clientWidth
      const width = Math.min(440, viewportWidth - 24)
      const left = Math.min(viewportWidth - width - 12, Math.max(12, rect.left + rect.width / 2 - width / 2))
      element.style.setProperty('--notification-left', left + 'px')
      element.style.setProperty('--notification-top', rect.bottom + 12 + 'px')
      element.style.setProperty('--notification-arrow', rect.left + rect.width / 2 - left + 'px')
    }
    const show = () => {
      dismiss()
      if (mobile.matches) element.showModal()
      else {
        position()
        if (typeof element.showPopover === 'function') {
          element.setAttribute('popover', 'manual')
          element.showPopover()
        } else {
          element.show()
        }
      }
      element.querySelector('.notification-close').focus()
    }
    const outside = event => {
      if (!mobile.matches && !element.contains(event.target) && !anchor.contains(event.target)) onClose(false)
    }
    const escape = event => {
      if (event.key === 'Escape' && !mobile.matches) {
        event.preventDefault()
        onClose()
      }
    }
    show()
    mobile.addEventListener('change', show)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, { passive: true })
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      dismiss()
      mobile.removeEventListener('change', show)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [button, onClose])

  return (
    <dialog ref={panel} id={id} className="notification-dialog" aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget && event.currentTarget.open) onClose() }}>
      <div className="notification-panel-content">
        <header className="notification-heading">
          <span className="notification-icon"><Icon name="bell" /></span>
          <div><h2 id={titleId}>{title}</h2><p>{subtitle}</p></div>
          <button type="button" className="notification-close" aria-label="Đóng thông báo" onClick={() => onClose()}>×</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function NotificationState({ title, children }) {
  return <div className="notification-state notification-empty">
    <span className="notification-illustration"><Icon name="bell" /></span>
    <strong>{title}</strong>
    {children}
  </div>
}

function NotificationContent({ item, showClock, admin }) {
  const message = displayMessage(item)
  return (
    <>
      <span className="notification-icon" data-icon={item.icon}><Icon name={item.icon} /></span>
      <span className="notification-copy">
        <span className="notification-row-heading">
          <strong>{item.title}</strong>
          {item.orderStatus && <OrderStatus status={item.orderStatus} />}
        </span>
        <span title={message !== item.message ? item.message : undefined}>{message}</span>
        {item.category && <small>{item.category}</small>}
        {item.createdAt ? <time dateTime={item.createdAt} title={fullTime.format(new Date(item.createdAt))}>
          {showClock ? clockTime.format(new Date(item.createdAt)) : timeLabel(item.createdAt)}
        </time> : <span>Vừa xong</span>}
        {(admin || item.requestId) && <span className="notification-action">Xem chi tiết →</span>}
      </span>
      {!item.read && <span className="notification-dot" role="img" aria-label="Chưa đọc" />}
    </>
  )
}

export function NotificationPreviewCard({ item }) {
  return <ul className="notification-list">
    <li className="is-unread"><div className="notification-item"><NotificationContent item={item} /></div></li>
  </ul>
}

function NotificationRow({ item, admin, busy, showClock, onSelect, onRemove }) {
  return (
    <li className={item.read ? '' : 'is-unread'}>
      <button type="button" className="notification-item" disabled={busy} onClick={() => void onSelect(item)}>
        <NotificationContent item={item} admin={admin} showClock={showClock} />
      </button>
      <button type="button" className="notification-delete" disabled={busy} onClick={() => void onRemove(item)}
        aria-label={`Xóa thông báo: ${item.title}`} title="Xóa thông báo"><Icon name="trash" /></button>
    </li>
  )
}

export default function NotificationCenter({
  token, role, restoreError, refreshVersion, reopenVersion, request, onAdminSelect, onSignIn, onOrder, onCustomRequest, onOffers,
}) {
  const admin = role === 'admin'
  const filters = admin ? adminFilters : customerFilters
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [ring, setRing] = useState(0)
  const [toast, setToast] = useState(null)
  const pending = useRef(null)
  const observed = useRef(null)
  const lastReopen = useRef(reopenVersion)
  const filterGroup = useRef(null)
  const button = useRef(null)
  const panelId = useId()

  const sync = useCallback(async (suffix = '', method = 'GET') => {
    if (!token || pending.current?.mutation || (method === 'GET' && pending.current)) return false
    pending.current?.controller.abort()
    const controller = new AbortController()
    const mutation = method !== 'GET'
    pending.current = { controller, mutation }
    if (mutation) setBusy(true)
    try {
      const path = admin ? '/admin/notifications' : '/notifications'
      const response = await request(path + suffix, { method, token, signal: controller.signal })
      if (controller.signal.aborted) return false
      if (!Array.isArray(response?.items) || !Number.isInteger(response.unreadCount)) {
        throw new Error('Dữ liệu thông báo không hợp lệ.')
      }
      const items = response.items.filter(item => !String(item.id).startsWith('custom-workflow:'))
      const next = { ...response, items, unreadCount: items.filter(item => !item.read).length }
      const snapshot = observed.current
      if (!snapshot) {
        observed.current = { since: Date.parse(next.observedAt) || Date.now(), ids: new Set(next.items.map(item => item.id)) }
      } else {
        const newest = next.items.find(item => !item.read && !snapshot.ids.has(item.id) &&
          Date.parse(item.createdAt) > snapshot.since)
        for (const item of next.items) snapshot.ids.add(item.id)
        if (newest) {
          setRing(value => value + 1)
          setToast(newest)
        } else {
          setToast(current => current && next.items.some(item => item.id === current.id && !item.read) ? current : null)
        }
      }
      setData(next)
      setError('')
      return true
    } catch (failure) {
      if (!controller.signal.aborted) {
        const denied = failure.status === 401 || failure.status === 403
        if (denied) {
          setData(null)
          setToast(null)
          observed.current = null
        }
        setError(denied
          ? (admin ? 'Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.' : 'Phiên đăng nhập đã hết hạn.') :
          mutation ? 'Không thể cập nhật thông báo. Vui lòng thử lại.' :
          'Không thể tải thông báo. Vui lòng thử lại.')
      }
      return false
    } finally {
      if (pending.current?.controller === controller) {
        pending.current = null
        if (mutation) setBusy(false)
      }
    }
  }, [admin, request, token])

  useEffect(() => {
    if (!token) return
    const refresh = () => { if (!document.hidden) void sync() }
    const interval = window.setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
      pending.current?.controller.abort()
      pending.current = null
    }
  }, [sync, token])

  useEffect(() => {
    const refresh = window.setTimeout(() => void sync(), 0)
    return () => window.clearTimeout(refresh)
  }, [sync, refreshVersion])

  useEffect(() => {
    if (lastReopen.current === reopenVersion) return
    const timer = window.setTimeout(() => {
      lastReopen.current = reopenVersion
      if (role === 'customer') {
        setOpen(true)
        void sync()
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [reopenVersion, role, sync])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) requestAnimationFrame(() => button.current?.focus())
  }, [])

  async function select(item) {
    if (!item.read && !(await sync('/' + item.id, 'POST'))) return
    if (item.campaign) {
      if (filter === 'unread') filterGroup.current?.querySelector('[aria-pressed="true"]')?.focus()
      return
    }
    close(false)
    if (admin) onAdminSelect(item.target)
    else if (item.requestId) onCustomRequest(item.requestId)
    else if (item.type === 'offer') onOffers()
    else onOrder(item.orderId)
  }

  async function remove(item) {
    if (await sync('/' + item.id, 'DELETE')) {
      filterGroup.current?.querySelector('[aria-pressed="true"]')?.focus()
    }
  }

  function openCampaigns(view) {
    close(false)
    onAdminSelect({ section: 'notifications', view })
  }

  const unreadCount = data?.unreadCount ?? 0
  const visible = (data?.items ?? []).filter(item =>
    filter === 'all' || (filter === 'unread' ? !item.read : filter === item.type))

  return (
    <>
      <button
        ref={button}
        className="header-search header-notifications"
        type="button"
        aria-label={unreadCount ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => { if (open) close(); else { setOpen(true); setFilter('all'); void sync() } }}
      >
        <span key={ring} className={ring ? 'notification-ring' : undefined}><Icon name="bell" /></span>
        {unreadCount > 0 && <span className="notification-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {token && <NotificationToast item={toast} onClose={() => setToast(null)} />}
      {open && (
        <NotificationPanel id={panelId} button={button} onClose={close}
          title={admin ? 'Thông báo quản trị' : 'Thông báo'}
          subtitle={admin ? 'Cập nhật hoạt động cửa hàng' : 'Cập nhật mới nhất từ Góc Ngọt'}>
          {admin && !token ? (
            <p className="notification-state">Đăng nhập lại bằng phiên quản trị để xem thông báo cửa hàng.</p>
          ) : role === 'restoring' ? (
            <div className="notification-state">
              {restoreError ? <>
                <p role="alert">{restoreError}</p>
                <button type="button" className="notification-primary" onClick={() => { close(false); onSignIn() }}>Mở tài khoản</button>
              </> : <p role="status">Đang kiểm tra phiên đăng nhập…</p>}
            </div>
          ) : role === 'guest' ? (
            <NotificationState title="Đừng bỏ lỡ điều ngọt ngào!">
              <p>Đăng nhập để theo dõi đơn hàng, nhận ưu đãi và những cập nhật mới nhất từ Góc Ngọt.</p>
              <button type="button" className="notification-primary" onClick={() => { close(false); onSignIn() }}>Đăng nhập ngay</button>
            </NotificationState>
          ) : (
            <>
              <div className="notification-toolbar">
                <div ref={filterGroup} className="notification-filters" role="group" aria-label="Lọc thông báo" data-admin={admin}>
                  {filters.map(([id, label]) => (
                    <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
                  ))}
                </div>
                <div className="notification-summary">
                  <span aria-live="polite">{data ? `${unreadCount} chưa đọc` : ''}</span>
                  <button type="button" disabled={!unreadCount || busy} onClick={() => void sync('/read-all', 'POST')}>
                    <Icon name="checks" />Đánh dấu tất cả đã đọc
                  </button>
                </div>
              </div>
              <div className="notification-feed" aria-busy={busy}>
                {error && (
                  <div className="notification-state">
                    <p role="alert">{error}</p>
                    <button type="button" className="button" onClick={() => void sync()}>Tải lại</button>
                  </div>
                )}
                {!data && !error && <p role="status" className="notification-state notification-loading">Đang tải thông báo…</p>}
                {data && !visible.length && <NotificationState title="Chưa có thông báo">
                  <p>{filter === 'all'
                    ? (admin ? 'Các hoạt động của cửa hàng sẽ xuất hiện tại đây.' : 'Thông tin đơn hàng, ưu đãi và cập nhật từ Góc Ngọt sẽ xuất hiện tại đây.')
                    : filters.find(([id]) => id === filter)[2]}</p>
                </NotificationState>}
                {groupNotifications(visible).map(group => (
                  <section className="notification-group" key={group.title} aria-label={group.title}>
                    <h3>{group.title}</h3>
                    <ul className="notification-list">
                      {group.items.map(item => <NotificationRow key={item.id} item={item} admin={admin} busy={busy} showClock={group.showClock}
                        onSelect={select} onRemove={remove} />)}
                    </ul>
                  </section>
                ))}
              </div>
              {admin && <footer className="notification-footer" aria-label="Tác vụ thông báo">
                <button type="button" onClick={() => openCampaigns('history')}><Icon name="manage" />Quản lý thông báo</button>
                <button type="button" onClick={() => openCampaigns('compose')}><Icon name="send" />Gửi thông báo</button>
              </footer>}
            </>
          )}
        </NotificationPanel>
      )}
    </>
  )
}
