import { useCallback, useEffect, useRef, useState } from 'react'
import { ShopDialog } from './ShopActions.jsx'
import './NotificationCenter.css'

const filters = [
  ['all', 'Tất cả', 'Chưa có thông báo nào.'],
  ['unread', 'Chưa đọc', 'Bạn đã đọc hết thông báo.'],
  ['order', 'Đơn hàng', 'Chưa có thông báo đơn hàng.'],
  ['offer', 'Ưu đãi', 'Chưa có thông báo ưu đãi.'],
]

const iconPaths = {
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9M10 21h4',
  order: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9M8 5.25l8 4.5',
  truck: 'M1 5h14v12H1zM15 9h4l4 4v4h-8M7 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0ZM21 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  offer: 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8H8a2.5 2.5 0 1 1 2.4-3.2L12 8Zm0 0h4a2.5 2.5 0 1 0-2.4-3.2L12 8Z',
  review: 'm12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  checks: 'm2 12 4 4L16 6m-5 10 2 2L23 8',
}

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconPaths[name]} /></svg>
}

const relativeTime = new Intl.RelativeTimeFormat('vi', { numeric: 'always' })
const fullTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

function timeLabel(date) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60000))
  if (!minutes) return 'Vừa xong'
  if (minutes < 60) return relativeTime.format(-minutes, 'minute')
  if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour')
  if (minutes < 10080) return relativeTime.format(-Math.floor(minutes / 1440), 'day')
  return fullTime.format(new Date(date))
}

export default function NotificationCenter({ token, refreshVersion, request, onSignIn, onOrder, onOffers }) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [ring, setRing] = useState(0)
  const pending = useRef(null)
  const unreadIds = useRef(null)
  const filterGroup = useRef(null)

  const sync = useCallback(async (suffix = '', method = 'GET') => {
    if (!token || pending.current?.mutation || (method === 'GET' && pending.current)) return false
    pending.current?.controller.abort()
    const controller = new AbortController()
    const mutation = method !== 'GET'
    pending.current = { controller, mutation }
    if (mutation) setBusy(true)
    try {
      const next = await request('/notifications' + suffix, { method, token, signal: controller.signal })
      if (controller.signal.aborted) return false
      if (!Array.isArray(next?.items) || !Number.isInteger(next.unreadCount)) {
        throw new Error('Dữ liệu thông báo không hợp lệ.')
      }
      const ids = next.items.filter(item => !item.read).map(item => item.id)
      if (unreadIds.current && ids.some(id => !unreadIds.current.has(id))) setRing(value => value + 1)
      unreadIds.current = new Set(ids)
      setData(next)
      setError('')
      return true
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure.status === 401 ? 'Phiên đăng nhập đã hết hạn.' :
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
  }, [request, token])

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

  function close() {
    setOpen(false)
  }

  async function select(item) {
    if (!item.read && !(await sync('/' + item.id, 'POST'))) return
    close()
    if (item.type === 'offer') onOffers()
    else onOrder(item.orderId)
  }

  async function remove(item) {
    if (await sync('/' + item.id, 'DELETE')) {
      filterGroup.current?.querySelector('[aria-pressed="true"]')?.focus()
    }
  }

  const unreadCount = data?.unreadCount ?? 0
  const visible = (data?.items ?? []).filter(item =>
    filter === 'all' || (filter === 'unread' ? !item.read : filter === item.type))

  return (
    <>
      <button
        className="header-search header-notifications"
        type="button"
        aria-label={unreadCount ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setOpen(true); setFilter('all'); void sync() }}
      >
        <span key={ring} className={ring ? 'notification-ring' : undefined}><Icon name="bell" /></span>
        {unreadCount > 0 && <span className="notification-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {open && (
        <ShopDialog className="notification-dialog" onClose={close}
          title={<span className="notification-title"><span className="notification-icon"><Icon name="bell" /></span>Thông báo</span>}>
          {!token ? (
            <div className="notification-state">
              <p>Đăng nhập để xem thông báo của bạn.</p>
              <button type="button" className="button" onClick={() => { close(); onSignIn() }}>Đăng nhập</button>
            </div>
          ) : (
            <>
              <div className="notification-toolbar">
                <div ref={filterGroup} className="notification-filters" role="group" aria-label="Lọc thông báo">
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
              {error && (
                <div className="notification-state">
                  <p role="alert">{error}</p>
                  <button type="button" className="button" onClick={() => void sync()}>Tải lại</button>
                </div>
              )}
              {!data && !error && <p role="status" className="notification-state notification-loading">Đang tải thông báo…</p>}
              {data && !visible.length && <p className="notification-state">{filters.find(([id]) => id === filter)[2]}</p>}
              {visible.length > 0 && (
                <ul className="notification-list" aria-label="Danh sách thông báo" aria-busy={busy}>
                  {visible.map(item => (
                    <li key={item.id} className={item.read ? '' : 'is-unread'}>
                      <button type="button" className="notification-item" disabled={busy} onClick={() => void select(item)}>
                        <span className="notification-icon"><Icon name={item.icon} /></span>
                        <span className="notification-copy">
                          <strong>{item.title}</strong>
                          <span>{item.message}</span>
                          <time dateTime={item.createdAt} title={fullTime.format(new Date(item.createdAt))}>{timeLabel(item.createdAt)}</time>
                        </span>
                        {!item.read && <span className="notification-dot" role="img" aria-label="Chưa đọc" />}
                      </button>
                      <button type="button" className="notification-delete" disabled={busy} onClick={() => void remove(item)}
                        aria-label={`Xóa thông báo: ${item.title}`} title="Xóa thông báo"><Icon name="trash" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </ShopDialog>
      )}
    </>
  )
}
