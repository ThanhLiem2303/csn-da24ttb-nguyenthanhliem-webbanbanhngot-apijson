import { useEffect, useRef, useState } from 'react'
import { campaignAudiences, campaignLimits, campaignTypes } from './notificationCampaign.js'
import './AdminNotificationCampaigns.css'

const path = '/admin/notification-campaigns'
const emptyDraft = { title: '', message: '', kind: 'general', audience: 'all' }
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
const percentFormat = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })

export default function AdminNotificationCampaigns({ request, initialView }) {
  const [draft, setDraft] = useState(emptyDraft)
  const [recipient, setRecipient] = useState(null)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState(null)
  const [preview, setPreview] = useState(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [sendNotice, setSendNotice] = useState('')
  const currentSend = useRef(null)
  const sendLock = useRef(false)
  const composeHeading = useRef(null)
  const historyHeading = useRef(null)

  const [hidden, setHidden] = useState(false)
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [history, setHistory] = useState(null)
  const [historyError, setHistoryError] = useState('')
  const [pendingAction, setPendingAction] = useState(null)
  const [updating, setUpdating] = useState(false)
  const searchTerm = draft.audience === 'customer' && !recipient ? query.trim() : ''
  const matches = search?.term === searchTerm ? search : null

  useEffect(() => {
    const heading = initialView === 'history' ? historyHeading.current :
      initialView === 'compose' ? composeHeading.current : null
    if (heading) {
      heading.focus({ preventScroll: true })
      heading.scrollIntoView({ block: 'start' })
    }
  }, [initialView])

  useEffect(() => {
    if (searchTerm.length < 2) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const items = await request(path + '/customers?q=' + encodeURIComponent(searchTerm), { signal: controller.signal })
        if (!controller.signal.aborted) setSearch({ term: searchTerm, items })
      } catch (error) {
        if (!controller.signal.aborted) setSearch({ term: searchTerm, error: error.message })
      }
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [request, searchTerm])

  useEffect(() => {
    const controller = new AbortController()
    request(path + '?page=' + page + '&hidden=' + Number(hidden), { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setHistory({ ...data, page, hidden, reload }) })
      .catch(error => { if (!controller.signal.aborted) setHistory({ error: error.message, page, hidden, reload }) })
    return () => controller.abort()
  }, [hidden, page, reload, request])

  function edit(key, value) {
    setDraft(current => ({ ...current, [key]: value }))
    setSendError('')
    setSendNotice('')
  }

  function prepare(event) {
    event.preventDefault()
    const content = {
      ...draft, title: draft.title.trim(), message: draft.message.trim(),
      customerId: draft.audience === 'customer' ? recipient?.id : null,
    }
    if (!content.title || !content.message || (content.audience === 'customer' && !content.customerId)) {
      setSendError('Nhập tiêu đề, nội dung và chọn khách hàng nhận thông báo.')
      return
    }
    const serialized = JSON.stringify(content)
    if (currentSend.current?.serialized !== serialized) {
      currentSend.current = { serialized, body: { ...content, id: crypto.randomUUID() } }
    }
    setSendError('')
    setPreview(currentSend.current.body)
  }

  async function sendCampaign() {
    if (sendLock.current || !preview) return
    sendLock.current = true
    setSending(true)
    setSendError('')
    try {
      const result = await request(path, { method: 'POST', body: JSON.stringify(preview) })
      setSendNotice(`Đã gửi thông báo đến ${result.recipientCount} khách hàng.`)
      setDraft(emptyDraft)
      setRecipient(null)
      setQuery('')
      setPreview(null)
      currentSend.current = null
      setPendingAction(null)
      setHidden(false)
      setPage(1)
      setReload(value => value + 1)
    } catch (error) {
      setSendError(error.message)
    } finally {
      sendLock.current = false
      setSending(false)
    }
  }

  async function applyHistoryAction() {
    if (!pendingAction || updating) return
    const { id, action } = pendingAction
    setUpdating(true)
    setHistoryError('')
    try {
      await request(`${path}/${id}/${action}`, { method: 'POST' })
      setPendingAction(null)
      if (action === 'hide' && history?.items?.length === 1 && page > 1) setPage(value => value - 1)
      setReload(value => value + 1)
    } catch (error) {
      setHistoryError(error.message)
    } finally {
      setUpdating(false)
    }
  }

  const historyReady = history?.page === page && history.hidden === hidden && history.reload === reload

  return (
    <div className="admin-store-content campaign-manager">
      <h3 id="admin-store-section-title">Quản lý thông báo</h3>
      <section className="campaign-card" aria-labelledby="campaign-compose">
        <h4 id="campaign-compose" ref={composeHeading} tabIndex={-1}>{preview ? 'Xem trước thông báo' : 'Soạn thông báo'}</h4>
        {preview ? (
          <div className="campaign-preview">
            <small>{campaignTypes[preview.kind].label} · {campaignAudiences[preview.audience]}
              {preview.audience === 'customer' && ` · ${recipient?.name} (${recipient?.email})`}</small>
            <strong>{preview.title}</strong>
            <p>{preview.message}</p>
            <div className="campaign-actions">
              <button type="button" className="button button-outline" disabled={sending} onClick={() => setPreview(null)}>Chỉnh sửa</button>
              <button type="button" className="button button-primary" disabled={sending} onClick={() => void sendCampaign()}>
                {sending ? 'Đang gửi…' : 'Xác nhận gửi'}
              </button>
            </div>
          </div>
        ) : (
          <form className="campaign-form" onSubmit={prepare}>
            <label>Tiêu đề<input value={draft.title} onChange={event => edit('title', event.target.value)}
              maxLength={campaignLimits.title} required /></label>
            <label>Nội dung<textarea value={draft.message} onChange={event => edit('message', event.target.value)}
              maxLength={campaignLimits.message} required rows={4} /></label>
            <div className="campaign-fields">
              <label>Loại thông báo<select value={draft.kind} onChange={event => edit('kind', event.target.value)}>
                {Object.entries(campaignTypes).map(([key, type]) => <option key={key} value={key}>{type.label}</option>)}
              </select></label>
              <label>Đối tượng nhận<select value={draft.audience} onChange={event => edit('audience', event.target.value)}>
                {Object.entries(campaignAudiences).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select></label>
            </div>
            {draft.audience === 'buyers' && <small>Khách có ít nhất một đơn hàng đã hoàn thành.</small>}
            {draft.audience === 'customer' && (recipient ? (
              <div className="campaign-recipient">
                <span>{recipient.name} · {recipient.email}</span>
                <button type="button" className="button button-outline" onClick={() => { setRecipient(null); setQuery(''); setSearch(null) }}>Đổi khách</button>
              </div>
            ) : (
              <div className="campaign-form">
                <label>Tìm khách hàng<input type="search" value={query} onChange={event => { setQuery(event.target.value); setSearch(null) }}
                  maxLength={100} placeholder="Nhập tên hoặc email" /></label>
                {searchTerm.length >= 2 && !matches && <small role="status">Đang tìm khách hàng…</small>}
                {matches?.error && <small role="alert">{matches.error}</small>}
                {matches?.items?.length === 0 && <small>Không tìm thấy khách hàng phù hợp.</small>}
                {Boolean(matches?.items?.length) && <ul className="campaign-search">
                  {matches.items.map(customer => <li key={customer.id}>
                    <button type="button" onClick={() => setRecipient(customer)}><strong>{customer.name}</strong><span>{customer.email}</span></button>
                  </li>)}
                </ul>}
              </div>
            ))}
            <div className="campaign-actions"><button className="button button-primary" type="submit">Xem trước</button></div>
          </form>
        )}
        {sendError && <p className="form-error" role="alert">{sendError}</p>}
        {sendNotice && <p role="status">{sendNotice}</p>}
      </section>

      <section className="campaign-card" aria-labelledby="campaign-history">
        <div className="campaign-history-heading">
          <h4 id="campaign-history" ref={historyHeading} tabIndex={-1}>Lịch sử gửi</h4>
          <button type="button" className="button button-outline" disabled={updating} onClick={() => setReload(value => value + 1)}>Làm mới</button>
        </div>
        <label className="campaign-hidden"><input type="checkbox" checked={hidden} disabled={updating}
          onChange={event => { setHidden(event.target.checked); setPage(1); setPendingAction(null); setHistoryError('') }} /> Xem lịch sử đã ẩn</label>
        {historyError && <p className="form-error" role="alert">{historyError}</p>}
        {!historyReady && <p role="status">Đang tải lịch sử gửi…</p>}
        {historyReady && history.error && <p className="form-error" role="alert">{history.error}</p>}
        {historyReady && history.items?.length === 0 && <p>{hidden ? 'Chưa có lịch sử đã ẩn.' : 'Chưa có thông báo đã gửi.'}</p>}
        {historyReady && history.items?.map(item => (
          <article className="campaign-history-item" key={item.id}>
            <h5>{item.title}</h5>
            <small>{campaignTypes[item.kind].label} · {campaignAudiences[item.audience]}
              {item.customerName && ` · ${item.customerName} (${item.customerEmail})`}</small>
            <time dateTime={item.sentAt}>{dateFormat.format(new Date(item.sentAt))}</time>
            <div className="campaign-reach">
              <span>{item.recipientCount} người nhận · {item.readCount} đã đọc</span>
              <strong>{percentFormat.format(item.readRate / 100)}</strong>
            </div>
            <progress max={100} value={item.readRate} aria-label={`Tỷ lệ đã đọc: ${item.title}`} />
            {item.revokedAt && <small>Đã thu hồi</small>}
            {pendingAction?.id === item.id ? (
              <div className="campaign-confirm">
                <p>{pendingAction.action === 'hide'
                  ? 'Ẩn mục này khỏi lịch sử mặc định. Khách hàng vẫn thấy thông báo đã gửi.'
                  : 'Thu hồi sẽ gỡ thông báo khỏi danh sách của tất cả người nhận. Số liệu đã ghi nhận vẫn được giữ lại.'}</p>
                <div className="campaign-actions">
                  <button type="button" className="button button-outline" disabled={updating} onClick={() => setPendingAction(null)}>Hủy</button>
                  <button type="button" className="button button-primary" disabled={updating} onClick={() => void applyHistoryAction()}>
                    {pendingAction.action === 'hide' ? 'Xác nhận ẩn' : 'Xác nhận thu hồi'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="campaign-actions">
                {!hidden && <button type="button" className="button button-outline" disabled={updating}
                  onClick={() => { setHistoryError(''); setPendingAction({ id: item.id, action: 'hide' }) }}>Ẩn khỏi lịch sử</button>}
                {!item.revokedAt && <button type="button" className="button button-outline" disabled={updating}
                  onClick={() => { setHistoryError(''); setPendingAction({ id: item.id, action: 'revoke' }) }}>Thu hồi</button>}
              </div>
            )}
          </article>
        ))}
        {(page > 1 || (historyReady && history.hasMore)) && <div className="campaign-actions">
          <button type="button" className="button button-outline" disabled={page <= 1 || updating}
            onClick={() => { setPendingAction(null); setPage(value => value - 1) }}>Trang trước</button>
          <span>Trang {page}</span>
          <button type="button" className="button button-outline" disabled={!historyReady || !history.hasMore || updating}
            onClick={() => { setPendingAction(null); setPage(value => value + 1) }}>Trang sau</button>
        </div>}
      </section>
    </div>
  )
}
