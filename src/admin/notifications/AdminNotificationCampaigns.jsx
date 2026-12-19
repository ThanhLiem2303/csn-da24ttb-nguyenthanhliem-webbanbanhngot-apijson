import { useEffect, useRef, useState } from 'react'
import { campaignAudiences, campaignLimits, campaignTypes } from '../../notificationCampaign.js'
import { Icon as NotificationIcon, NotificationPreviewCard } from '../../features/notifications/NotificationCenter.jsx'
import './AdminNotificationCampaigns.css'

const path = '/admin/notification-campaigns'
const emptyDraft = { title: '', message: '', kind: 'general', audience: 'all' }
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
const percentFormat = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })
const numberFormat = new Intl.NumberFormat('vi-VN')
const templates = [
  { kind: 'promotion', title: 'Ưu đãi cuối tuần', message: 'Cuối tuần này, mời bạn ghé Góc Ngọt để khám phá những ưu đãi dành cho các món bánh yêu thích.' },
  { kind: 'product', title: 'Bánh mới tại Góc Ngọt', message: 'Góc Ngọt vừa bổ sung một món bánh mới vào thực đơn. Mời bạn ghé xem và chọn món cho dịp sắp tới.' },
  { kind: 'care', title: 'Cảm ơn bạn đã chọn Góc Ngọt', message: 'Góc Ngọt cảm ơn bạn đã đồng hành cùng tiệm. Nếu cần hỗ trợ về bánh hoặc đơn hàng, bạn hãy liên hệ với tiệm nhé.' },
  { kind: 'general', title: 'Thông báo lịch hoạt động ngày lễ', message: 'Góc Ngọt xin cập nhật lịch nhận đơn và giao bánh trong dịp lễ. Bạn vui lòng kiểm tra lịch trước khi đặt bánh.' },
  { kind: 'general', title: 'Cập nhật từ Góc Ngọt', message: 'Góc Ngọt có thông tin mới dành cho bạn. Cảm ơn bạn đã theo dõi và ủng hộ tiệm.' },
]

export default function AdminNotificationCampaigns({ request, initialView }) {
  const [tab, setTab] = useState(initialView === 'history' ? 'history' : 'compose')
  const [device, setDevice] = useState('desktop')
  const [template, setTemplate] = useState(null)
  const [estimate, setEstimate] = useState(null)
  const [estimateVersion, setEstimateVersion] = useState(0)
  const [stats, setStats] = useState(null)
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
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyKind, setHistoryKind] = useState('')
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [history, setHistory] = useState(null)
  const [historyError, setHistoryError] = useState('')
  const [pendingAction, setPendingAction] = useState(null)
  const [updating, setUpdating] = useState(false)
  const searchTerm = draft.audience === 'customer' && !recipient ? query.trim() : ''
  const matches = search?.term === searchTerm ? search : null
  const recipientParams = new URLSearchParams({ audience: draft.audience })
  if (draft.audience === 'customer' && recipient) recipientParams.set('customerId', recipient.id)
  const estimateKey = draft.audience === 'customer' && !recipient ? '' : recipientParams.toString()
  const estimateReady = estimate?.key === estimateKey && estimate.version === estimateVersion
  const recipientCount = estimateReady ? estimate.recipientCount : undefined
  const titleError = draft.title.length > campaignLimits.title ? 'Tiêu đề vượt quá 100 ký tự.' :
    draft.title && !draft.title.trim() ? 'Tiêu đề không được chỉ chứa khoảng trắng.' : ''
  const messageError = draft.message.length > campaignLimits.message ? 'Nội dung vượt quá 500 ký tự.' :
    draft.message && !draft.message.trim() ? 'Nội dung không được chỉ chứa khoảng trắng.' : ''
  const canPrepare = Boolean(draft.title.trim() && draft.message.trim() && !titleError && !messageError &&
    !/\0/.test(draft.title + draft.message) && recipientCount > 0)
  const audienceLabel = recipient && draft.audience === 'customer' ? `${recipient.name} (${recipient.email})` :
    campaignAudiences[draft.audience]
  const historyParams = new URLSearchParams({ page, hidden: Number(hidden), kind: historyKind, q: historyQuery.trim() }).toString()
  const currentType = campaignTypes[draft.kind]

  useEffect(() => {
    const heading = initialView === 'history' ? historyHeading.current :
      initialView === 'compose' ? composeHeading.current : null
    if (heading) {
      heading.focus({ preventScroll: true })
      heading.scrollIntoView({ block: 'start' })
    }
  }, [initialView])

  useEffect(() => {
    if (!estimateKey) return
    const controller = new AbortController()
    request(path + '/recipient-count?' + estimateKey, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setEstimate({ ...result, key: estimateKey, version: estimateVersion })
      })
      .catch(error => {
        if (!controller.signal.aborted) setEstimate({ error: error.message, key: estimateKey, version: estimateVersion })
      })
    return () => controller.abort()
  }, [estimateKey, estimateVersion, request])

  useEffect(() => {
    const controller = new AbortController()
    request(path + '/stats', { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setStats(result) })
      .catch(error => { if (!controller.signal.aborted) setStats({ error: error.message }) })
    return () => controller.abort()
  }, [reload, request])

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
    if (tab !== 'history') return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      request(path + '?' + historyParams, { signal: controller.signal })
        .then(data => { if (!controller.signal.aborted) setHistory({ ...data, key: historyParams, reload }) })
        .catch(error => { if (!controller.signal.aborted) setHistory({ error: error.message, key: historyParams, reload }) })
    }, 180)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [historyParams, reload, request, tab])

  function edit(key, value) {
    setDraft(current => ({ ...current, [key]: value }))
    setSendError('')
    setSendNotice('')
  }

  function clearDraft() {
    setDraft(emptyDraft)
    setRecipient(null)
    setQuery('')
    setSearch(null)
    setTemplate(null)
    setSendNotice('')
    setSendError('')
  }

  function applyTemplate(sample) {
    setDraft(current => ({ ...current, ...sample }))
    setTemplate(null)
    setSendError('')
    setSendNotice('')
  }

  function prepare(event) {
    event.preventDefault()
    if (!canPrepare) return
    const content = {
      ...draft, title: draft.title.trim(), message: draft.message.trim(),
      customerId: draft.audience === 'customer' ? recipient?.id : null,
    }
    const serialized = JSON.stringify(content)
    if (currentSend.current?.serialized !== serialized) {
      currentSend.current = { serialized, body: { ...content, id: crypto.randomUUID() } }
    }
    setSendError('')
    setPreview({ body: currentSend.current.body, recipientCount, audienceLabel })
  }

  async function sendCampaign() {
    if (sendLock.current || !preview) return
    sendLock.current = true
    setSending(true)
    setSendError('')
    try {
      const result = await request(path, { method: 'POST', body: JSON.stringify(preview.body) })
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
      if (error.status === 422) {
        setPreview(null)
        setEstimateVersion(value => value + 1)
      }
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

  const historyReady = history?.key === historyParams && history.reload === reload

  return (
    <div className="admin-store-content campaign-manager">
      <header className="campaign-heading">
        <div><h3 id="admin-store-section-title">Quản lý thông báo</h3>
          <p>Gửi cập nhật từ Góc Ngọt và theo dõi mức độ khách hàng đã đọc.</p></div>
        <NotificationIcon name="bell" />
      </header>
      <dl className="campaign-stats">
        {[
          ['send', 'Tổng thông báo đã gửi', stats?.sentCount],
          ['heart', 'Tổng lượt nhận thông báo', stats?.recipientCount],
          ['checks', 'Tỷ lệ đã đọc', stats?.readRate == null ? undefined : percentFormat.format(stats.readRate / 100)],
        ].map(([icon, label, value]) => <div key={label}>
          <NotificationIcon name={icon} />
          <dt>{label}</dt><dd>{typeof value === 'number' ? numberFormat.format(value) : value ?? '—'}</dd>
        </div>)}
      </dl>
      {stats?.error && <p className="form-error" role="alert">Không tải được thống kê. <button type="button"
        className="button button-outline" onClick={() => setReload(value => value + 1)}>Thử lại</button></p>}
      <div className="campaign-tabs" role="tablist" aria-label="Chế độ quản lý thông báo" onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        const next = event.key === 'Home' || (event.key !== 'End' && tab === 'history') ? 'compose' : 'history'
        setTab(next)
        event.currentTarget.querySelector('#campaign-tab-' + next)?.focus()
      }}>
        {[['compose', 'Soạn thông báo'], ['history', 'Lịch sử gửi']].map(([view, label]) =>
          <button type="button" role="tab" key={view} id={'campaign-tab-' + view} aria-selected={tab === view}
            aria-controls="campaign-tab-panel" tabIndex={tab === view ? 0 : -1} onClick={() => setTab(view)}>{label}</button>)}
      </div>
      <div id="campaign-tab-panel" role="tabpanel" aria-labelledby={'campaign-tab-' + tab}>
      {tab === 'compose' ? <div className="campaign-composer">
        <section className="campaign-card" aria-labelledby="campaign-compose">
          <h4 id="campaign-compose" ref={composeHeading} tabIndex={-1}>Soạn thông báo</h4>
          <form className="campaign-form" onSubmit={prepare} id="campaign-form">
            <fieldset disabled={Boolean(preview)} className="campaign-form">
            <label>Mẫu thông báo nhanh<select value={template == null ? '' : String(template)} onChange={event => {
              if (!event.target.value) return
              const index = Number(event.target.value)
              if (draft.title || draft.message) setTemplate(index)
              else applyTemplate(templates[index])
            }}>
              <option value="">Chọn một mẫu để bắt đầu</option>
              {['Khuyến mãi cuối tuần', 'Giới thiệu sản phẩm mới', 'Tri ân khách hàng', 'Thông báo ngày lễ', 'Thông báo chung']
                .map((name, index) => <option key={name} value={index}>{name}</option>)}
            </select></label>
            {template != null && <div className="campaign-confirm">
              <p>Thay tiêu đề, nội dung và loại của bản nháp bằng mẫu đã chọn?</p>
              <div className="campaign-actions">
                <button type="button" className="button button-outline" onClick={() => setTemplate(null)}>Giữ bản nháp</button>
                <button type="button" className="button button-primary" onClick={() => applyTemplate(templates[template])}>Dùng mẫu</button>
              </div>
            </div>}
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
            <label>Tiêu đề<input value={draft.title} placeholder="Ví dụ: Ưu đãi cuối tuần tại Góc Ngọt"
              onChange={event => edit('title', event.target.value)} maxLength={campaignLimits.title} required
              aria-invalid={Boolean(titleError)} aria-describedby="campaign-title-count" />
              <small id="campaign-title-count" className="campaign-field-meta">{titleError || `${draft.title.length}/${campaignLimits.title}`}</small>
            </label>
            <label>Nội dung<textarea value={draft.message} placeholder="Nhập nội dung khách hàng sẽ nhận"
              onChange={event => edit('message', event.target.value)} maxLength={campaignLimits.message} required rows={5}
              aria-invalid={Boolean(messageError)} aria-describedby="campaign-message-count" />
              <small id="campaign-message-count" className="campaign-field-meta">{messageError || `${draft.message.length}/${campaignLimits.message}`}</small>
            </label>
            <div className="campaign-actions"><button className="button button-outline" type="button"
              disabled={draft === emptyDraft && !recipient && !query && template == null} onClick={clearDraft}>Xóa nội dung nhập</button></div>
            </fieldset>
          </form>
        </section>

        <aside className="campaign-card campaign-preview" aria-label="Xem trước trực tiếp">
          <h4>Xem trước trực tiếp</h4>
          <div className="campaign-tabs" role="group" aria-label="Thiết bị xem trước">
            <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Máy tính</button>
            <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Điện thoại</button>
          </div>
          <div className="campaign-notification-preview" data-device={device}>
            <div className="campaign-preview-title"><NotificationIcon name="bell" /><strong>Thông báo</strong></div>
            <NotificationPreviewCard item={{
              title: draft.title.trim() || 'Tiêu đề thông báo',
              message: draft.message.trim() || 'Nội dung sẽ xuất hiện tại đây.',
              category: currentType.label, icon: currentType.icon,
            }} />
          </div>
          <div className="campaign-estimate">
            <p><strong>{audienceLabel}</strong></p>
            <p role="status">{!estimateKey ? 'Chọn một khách hàng để tính lượt nhận.' :
              estimateReady && estimate.error ? 'Không tính được số người nhận.' :
              recipientCount == null ? 'Đang tính số người nhận…' :
              recipientCount === 0 ? 'Chưa có người nhận phù hợp.' :
              `Dự kiến ${numberFormat.format(recipientCount)} người nhận`}</p>
            {estimateReady && estimate.error && <button type="button" className="button button-outline"
              onClick={() => setEstimateVersion(value => value + 1)}>Tính lại</button>}
          </div>
          {preview ? <div className="campaign-confirm">
            <p>Gửi đến <strong>{preview.audienceLabel}</strong> · {numberFormat.format(preview.recipientCount)} người dự kiến nhận.</p>
            <div className="campaign-actions">
              <button type="button" className="button button-outline" disabled={sending} onClick={() => setPreview(null)}>Chỉnh sửa</button>
              <button type="button" className="button button-primary" disabled={sending} onClick={() => void sendCampaign()}>
                {sending ? 'Đang gửi…' : 'Xác nhận gửi'}
              </button>
            </div>
          </div> : <button type="submit" form="campaign-form" className="button button-primary" disabled={!canPrepare}>Tiếp tục gửi</button>}
          {sendError && <p className="form-error" role="alert">{sendError}</p>}
          {sendNotice && <p role="status">{sendNotice}</p>}
        </aside>
      </div> : (

      <section className="campaign-card" aria-labelledby="campaign-history">
        <div className="campaign-history-heading">
          <h4 id="campaign-history" ref={historyHeading} tabIndex={-1}>Lịch sử gửi</h4>
          <button type="button" className="button button-outline" disabled={updating} onClick={() => setReload(value => value + 1)}>Làm mới</button>
        </div>
        <div className="campaign-fields campaign-history-filters">
          <label>Tìm thông báo<input type="search" value={historyQuery} maxLength={100} placeholder="Nhập tiêu đề hoặc nội dung"
            onChange={event => { setHistoryQuery(event.target.value); setPage(1); setPendingAction(null) }} /></label>
          <label>Loại thông báo<select value={historyKind}
            onChange={event => { setHistoryKind(event.target.value); setPage(1); setPendingAction(null) }}>
            <option value="">Tất cả loại thông báo</option>
            {Object.entries(campaignTypes).map(([key, type]) => <option key={key} value={key}>{type.label}</option>)}
          </select></label>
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
            <details className="campaign-history-detail"><summary>Xem nội dung đã gửi</summary><p>{item.message}</p></details>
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
      )}
      </div>
    </div>
  )
}
