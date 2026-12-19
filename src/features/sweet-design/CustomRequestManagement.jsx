import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../notifications/NotificationCenter.jsx'
import { vietnamToday } from '../../shopOffers.js'
import './CustomRequestManagement.css'

const pageSize = 5
const pickup = value => value?.split('-').reverse().join('/') || '—'
const code = request => '#' + (request.requestCode || request.id)
const button = 'button button-outline'

function Reference({ request, detail = false }) {
  const [zoom, setZoom] = useState(false)
  if (!request.image?.data) return <div className="request-photo request-photo-empty"><Icon name="chef" /></div>
  const image = <img src={`data:${request.image.type};base64,${request.image.data}`} alt="Ảnh mẫu khách hàng gửi" />
  return detail ? <button type="button" className={`request-photo${zoom ? ' is-zoomed' : ''}`}
    aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{image}<span>{zoom ? 'Thu nhỏ ảnh' : 'Phóng to ảnh tham khảo'}</span></button>
    : <div className="request-photo">{image}</div>
}

function Swatch({ color }) {
  if (!/^#[\da-f]{6}$/i.test(color || '')) return null
  return <span className="request-swatch" style={{ backgroundColor: color }} aria-label={color} role="img" />
}

function RequestCard({ request, admin, open, copy }) {
  return <article className="request-card">
    <header><div className="request-code"><strong>{code(request)}</strong>
      <button type="button" className="request-copy" title="Sao chép mã" aria-label={`Sao chép mã ${code(request)}`} onClick={() => copy(code(request))}><Icon name="copy" /></button>
    </div></header>
    <div className="request-card-main">
      <Reference request={request} />
      <div><strong>{request.type} · {request.size}</strong>
        <small>{[admin && request.customer?.name, request.flavor].filter(Boolean).join(' · ')} <Swatch color={request.color} /></small>
      </div>
      <div className="request-pickup"><small>Ngày nhận bánh</small><strong>{pickup(request.pickupDate)}</strong></div>
    </div>
    {request.inscription && <p className="request-inscription">Chữ trên bánh · {request.inscription}</p>}
    <footer><button className={button} type="button" data-request-detail={request.id} onClick={() => open(request.id)}>Xem chi tiết</button>
    </footer>
  </article>
}

function Studio({ request, admin, back }) {
  const heading = useRef(null)
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  return <div className="request-studio">
    <button type="button" className={button} onClick={back}>← Quay lại danh sách</button>
    <header className="request-toolbar">
      <div><h3 id="admin-store-section-title" tabIndex={-1} ref={heading}>Chi tiết yêu cầu đặt bánh</h3><small>{code(request)}</small></div>
    </header>
    <div className={`request-studio-grid${request.image?.data ? '' : ' no-reference'}`}>
      {request.image?.data && <Reference request={request} detail />}
      <section className="request-design-info"><h4>Thông tin thiết kế bánh</h4><dl>
        {[['Loại bánh', request.type], ['Kích thước', request.size], ['Hương vị', request.flavor],
          ['Màu chủ đạo', <><Swatch color={request.color} /> {request.color || '—'}</>],
          ['Ngày nhận bánh', pickup(request.pickupDate)], ['Chữ trên bánh', request.inscription || '—'],
          ...(request.notes ? [['Ghi chú', request.notes]] : [])].map(([key, value]) =>
          <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
      </dl>
      {!request.image?.data && <small className="request-no-reference">Khách hàng chưa gửi ảnh tham khảo</small>}
      </section>
      {admin && <section><h4>Thông tin khách hàng</h4><p>{request.customer?.name || '—'}</p>
        <p>{request.customer?.email}</p>{request.customer?.phone && <p>{request.customer.phone}</p>}</section>}
    </div>
  </div>
}

export default function CustomRequestManagement({ loadRequests, targetId, admin = false }) {
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState(targetId ?? null)
  const [feedback, setFeedback] = useState('')
  const root = useRef(null)
  const search = useRef(null)
  const savedScroll = useRef(0)
  const source = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    loadRequests(controller.signal).then(requests => {
      if (!controller.signal.aborted) setResult({ requests })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ error: error.message })
    })
    return () => controller.abort()
  }, [loadRequests, reload])

  function refresh() {
    setResult(null)
    setReload(value => value + 1)
  }

  const viewport = () => root.current?.closest('.admin-store-viewport, .shop-dialog-body')
  useLayoutEffect(() => {
    const region = root.current?.closest('.admin-store-viewport, .shop-dialog-body')
    if (region) region.scrollTop = selection ? 0 : savedScroll.current
    if (!selection && source.current) {
      root.current?.querySelector(`[data-request-detail="${CSS.escape(source.current)}"]`)?.focus({ preventScroll: true })
    }
  }, [selection])

  function open(id) {
    savedScroll.current = viewport()?.scrollTop || 0
    source.current = id
    setSelection(id)
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback('Đã sao chép mã yêu cầu.')
    } catch {
      setFeedback('Bạn có thể chọn và sao chép mã trên thẻ.')
    }
  }

  const requests = result?.requests || []
  const selected = requests.find(item => item.id === selection)
  const needle = query.trim().replace(/^#\s*/, '').toLocaleLowerCase('vi')
  const matches = requests.filter(item => [item.id, item.requestCode, item.customer?.name, item.customer?.email, item.type, item.flavor]
    .some(value => String(value ?? '').toLocaleLowerCase('vi').includes(needle)))
  const today = vietnamToday()
  const pickupRank = item => item.pickupDate >= today ? Date.parse(item.pickupDate) : Infinity
  const byRecent = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  matches.sort((a, b) => sort === 'pickup' ? pickupRank(a) - pickupRank(b) || byRecent(a, b)
    : sort === 'oldest' ? byRecent(b, a) : byRecent(a, b))
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const currentPage = Math.min(page, pages)
  const clear = () => { setQuery(''); setPage(1) }

  return <div className="request-management" ref={root}>
    {selected ? <Studio key={selected.id} request={selected} admin={admin} back={() => setSelection(null)} /> : <>
      <header className="request-toolbar"><div>
        <h3 id="admin-store-section-title">{admin ? 'Quản lý bánh đặt riêng' : 'Yêu cầu đặt bánh của tôi'}</h3>
        {admin && <p>Tiếp nhận và xem thông tin yêu cầu từ khách hàng.</p>}</div>
        <button type="button" className={button} onClick={refresh} disabled={!result}>Làm mới</button>
      </header>
      {!result ? <div className="request-skeleton" role="status" aria-label="Đang tải yêu cầu"><span /><span /><span /></div>
        : result.error ? <div className="request-empty" role="alert"><p>{result.error}</p>
          <button type="button" className={button} onClick={refresh}>Thử lại</button></div>
        : <>
          {selection && <p role="alert">Không tìm thấy yêu cầu đặt bánh trong danh sách.</p>}
          <div className="request-search">
            <div className="request-search-field"><Icon name="search" />
              <input ref={search} type="search" aria-label="Tìm yêu cầu" placeholder={admin ? 'Tìm mã, khách hàng, email hoặc tên bánh…' : 'Tìm mã hoặc tên bánh…'}
                value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} />
              {query && <button className="request-search-clear" type="button" aria-label="Xóa từ khóa" onClick={() => {
                setQuery('')
                setPage(1)
                search.current?.focus()
              }}>×</button>}
            </div>
            <select aria-label="Sắp xếp yêu cầu" value={sort} onChange={event => { setSort(event.target.value); setPage(1) }}>
              <option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="pickup">Ngày nhận sắp tới</option>
            </select>
          </div>
          <small role="status">{requests.length} yêu cầu đặt bánh{needle && ` · ${matches.length} kết quả`}{feedback && ` · ${feedback}`}</small>
          {!requests.length ? <p className="request-empty">Chưa có yêu cầu đặt bánh riêng.</p>
            : !matches.length ? <div className="request-empty"><p>Không tìm thấy yêu cầu.</p>
              <button type="button" className={button} onClick={clear}>Xóa từ khóa</button></div>
            : <div className="request-list">{matches.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(request =>
              <RequestCard key={request.id} request={request} admin={admin} open={open} copy={copy} />)}</div>}
          {pages > 1 && <nav className="request-pagination" aria-label="Trang yêu cầu">
            <button type="button" className={button} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trang trước</button>
            <span>{currentPage}/{pages}</span>
            <button type="button" className={button} disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Trang sau</button></nav>}
        </>}
    </>}
  </div>
}
