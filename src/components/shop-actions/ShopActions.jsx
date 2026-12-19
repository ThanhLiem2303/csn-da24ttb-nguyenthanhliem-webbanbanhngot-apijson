import { useEffect, useId, useRef, useState } from 'react'
import { customCakeOptions, isCouponActive, quoteOffers, referenceImageLimit, saleRates, shopCoupons, sweetCombo, vietnamToday } from '../../shopOffers.js'
import './SweetDesign.css'
import './SweetOffers.css'

export function ShopDialog({ title, onClose, className, closeDisabled = false, children }) {
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={`modal-card shop-dialog ${className}`}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="shop-dialog-content">
        <header className="shop-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button className="modal-close" type="button" onClick={onClose} disabled={closeDisabled} aria-label="Đóng">×</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const data = String(reader.result).split(',')[1]
      resolve({ name: file.name.slice(0, 120), type: file.type, data })
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}


const designColors = [
  ['Hồng dâu', '#d57494'], ['Hồng pastel', '#f2bccf'], ['Kem sữa', '#f0dfc3'],
  ['Xanh matcha', '#b9cca0'], ['Xanh pastel', '#b6cbe5'], ['Tím pastel', '#c9b5d9'],
  ['Chocolate', '#916956'], ['Trắng kem', '#fffdf5'],
]
const flavorColors = ['#f0dfc3', '#916956', '#b9cca0', '#d57494', '#e4b563', '#e8dbe5']
const typeIcons = [
  'M3 20h18M5 20v-7h14v7M5 16c2 2 4 2 7 0s5 2 7 0M8 13V9m4 4V8m4 5V9',
  'M4 20h16v-8L11 5 4 12zM4 15h16m-16 3h16M11 5V3',
  'M5 17a7 7 0 1 1 10 2H9a4 4 0 1 1 4-4h-2',
  'M5 12h14l-2 8H7zm0 0a3 3 0 0 1 3-4 4 4 0 0 1 8 0 3 3 0 0 1 3 4M9 15l1 3m5-3-1 3',
  'M4 7h16v13H4zM8 7V4h8v3m-4 3v7m-3-3h6',
]
const uploadIcon = 'M4 16v4h16v-4M12 16V4m-5 5 5-5 5 5'
const checkIcon = 'm5 12 4 4L19 6'
const dateLabel = value => value.split('-').reverse().join('/')
const imageSrc = image => `data:${image.type};base64,${image.data}`
const imageSize = ({ data }) => Math.ceil((data.length * 3 / 4 - (data.match(/=+$/)?.[0].length || 0)) / 1024)

function DesignRequestSummary({ request }) {
  const colorName = designColors.find(([, color]) => color === request.color.toLowerCase())?.[0] || 'Màu tùy chỉnh'
  const rows = [
    ['Loại bánh', request.type], ['Kích thước', request.size], ['Hương vị', request.flavor],
    ['Màu chủ đạo', <span key="color" className="design-summary-color"><i style={{ backgroundColor: request.color }} />{colorName}</span>],
    ['Ngày nhận bánh', dateLabel(request.pickupDate)], ['Thông điệp trên bánh', request.inscription?.trim() || 'Không có'],
  ]
  return <>
    <dl className="design-summary">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {request.image && <figure className="design-preview"><img src={imageSrc(request.image)} alt="Ảnh mẫu thiết kế" /><figcaption>{request.image.name}</figcaption></figure>}
  </>
}

function DesignIcon({ path }) {
  return <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

async function prepareReference(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size) {
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP hợp lệ.')
  }
  if (file.size > 20 * 1024 * 1024) throw new Error('Ảnh gốc quá lớn để xử lý. Hãy chọn ảnh nhỏ hơn 20 MB.')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const signature = [...header].map(byte => byte.toString(16).padStart(2, '0')).join('')
  const matchesFormat = {
    'image/jpeg': signature.startsWith('ffd8ff'),
    'image/png': signature.startsWith('89504e470d0a1a0a'),
    'image/webp': /^52494646[0-9a-f]{8}57454250$/.test(signature),
  }
  if (!matchesFormat[file.type]) throw new Error('Nội dung tệp không khớp với định dạng ảnh. Hãy chọn ảnh khác.')
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { resizeWidth: 1400, resizeQuality: 'high' })
  } catch {
    throw new Error('Không đọc được ảnh. Hãy chọn một tệp ảnh khác.')
  }

  try {
    if (file.size <= referenceImageLimit) return await readImage(file)
    const canvas = document.createElement('canvas')
    for (const scale of [1, 0.75, 0.5]) {
      const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height)) * scale
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const [mime, data] = canvas.toDataURL('image/webp', 0.8).split(',')
      if (mime === 'data:image/webp;base64' && data && imageSize({ data }) <= referenceImageLimit / 1024) {
        return { name: file.name.replace(/\.[^.]+$/, '').slice(0, 114) + '.webp', type: 'image/webp', data }
      }
    }
    throw new Error('Không thể nén ảnh xuống 400 KB. Hãy chọn ảnh nhỏ hơn.')
  } finally {
    bitmap.close()
  }
}

export function CustomCakeDialog({ draft, setDraft, supported, signedIn, onClose, onSignIn, onSubmit, onViewRequest }) {
  const [readingImage, setReadingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const imageVersion = useRef(0)
  const imageInput = useRef(null)
  const inFlight = useRef(false)
  const body = useRef(null)
  const stateHeading = useRef(null)
  const formId = useId()
  const colorName = designColors.find(([, color]) => color === draft.color.toLowerCase())?.[0] || 'Màu tùy chỉnh'
  const errors = {}
  if (!customCakeOptions.types.includes(draft.type)) errors.type = 'Vui lòng chọn loại bánh.'
  if (!customCakeOptions.sizes.includes(draft.size)) errors.size = 'Vui lòng chọn kích thước.'
  if (!customCakeOptions.flavors.includes(draft.flavor)) errors.flavor = 'Vui lòng chọn hương vị.'
  const date = new Date(draft.pickupDate)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.pickupDate) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== draft.pickupDate || draft.pickupDate < vietnamToday()) {
    errors.pickupDate = 'Chọn ngày nhận hợp lệ từ hôm nay trở đi.'
  }

  useEffect(() => () => { imageVersion.current += 1 }, [])
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
    stateHeading.current?.focus()
  }, [reviewing, confirmation])

  function update(key, value) {
    setDraft(current => ({ ...current, [key]: value }))
  }

  async function changeImage(file) {
    if (!file) return
    const version = ++imageVersion.current
    setImageError('')
    setReadingImage(true)
    try {
      const image = await prepareReference(file)
      if (version === imageVersion.current) update('image', image)
    } catch (failure) {
      if (version === imageVersion.current) setImageError(failure.message || 'Không thể xử lý ảnh.')
    } finally {
      if (version === imageVersion.current) setReadingImage(false)
    }
  }

  function review(event) {
    event.preventDefault()
    if (readingImage) return
    setAttempted(true)
    const invalid = Object.keys(errors)[0]
    if (invalid) {
      body.current?.querySelector(`[name="${invalid}"]`)?.focus()
      return
    }
    setError('')
    setReviewing(true)
  }

  async function submit() {
    if (!supported || inFlight.current) return
    if (Object.keys(errors).length) {
      setReviewing(false)
      return
    }
    if (!signedIn) {
      onSignIn()
      return
    }
    inFlight.current = true
    setSubmitting(true)
    setError('')
    try {
      const result = await onSubmit(draft)
      if (!result?.id) throw new Error('Máy chủ chưa xác nhận mã yêu cầu. Hãy liên hệ tiệm để kiểm tra.')
      setConfirmation(result)
      setDraft(current => ({ ...current, pickupDate: '', inscription: '', image: null }))
    } catch (failure) {
      setError(failure.message || 'Chưa gửi được yêu cầu. Vui lòng thử lại.')
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  function fieldError(key) {
    return attempted && errors[key] && <p id={`${formId}-${key}`} className="form-error" role="alert">{errors[key]}</p>
  }

  function choices(key, label, options) {
    const invalid = Boolean(attempted && errors[key])
    return <fieldset className={`design-choices design-${key}`}>
      <legend>{label} <span aria-hidden="true">*</span></legend>
      <div>{options.map((option, index) => <label key={option} className="design-choice">
        <input type="radio" name={key} value={option} checked={draft[key] === option} required
          aria-invalid={invalid} aria-describedby={invalid ? `${formId}-${key}` : undefined}
          onChange={() => update(key, option)} />
        <span>
          {key === 'type' && <DesignIcon path={typeIcons[index]} />}
          {key === 'flavor' && <i aria-hidden="true" style={{ backgroundColor: flavorColors[index] }} />}
          {option}
          {key === 'type' && <span className="design-choice-check"><DesignIcon path={checkIcon} /></span>}
        </span>
      </label>)}</div>
      {fieldError(key)}
    </fieldset>
  }

  return <ShopDialog title={<><span>Sweet <em>Design</em></span><small>Đặt bánh theo yêu cầu</small></>}
    className="custom-cake-dialog" closeDisabled={submitting} onClose={() => { if (!inFlight.current) onClose() }}>
    <div className="design-body" ref={body}>
      {confirmation ? <section className="design-result" role="status">
        <span className="design-success-icon"><DesignIcon path={checkIcon} /></span>
        <h3 ref={stateHeading} tabIndex={-1}>Đã gửi yêu cầu thành công!</h3>
        <p>Cảm ơn bạn đã lựa chọn Góc Ngọt Bakery. Tiệm đã tiếp nhận ý tưởng thiết kế và sẽ phản hồi sau khi xem xét yêu cầu.</p>
        <dl className="design-summary"><div><dt>Mã yêu cầu</dt><dd>#{confirmation.id}</dd></div></dl>
        {onViewRequest && <button type="button" className="button button-outline" onClick={() => onViewRequest(confirmation.id)}>Xem yêu cầu của tôi</button>}
      </section> : reviewing ? <section className="design-result">
        <h3 ref={stateHeading} tabIndex={-1}>Xem lại yêu cầu</h3>
        <DesignRequestSummary request={draft} />
        {error && <p className="form-error" role="alert">{error}</p>}
        {!supported && <p role="status">Máy chủ hiện chưa hỗ trợ gửi yêu cầu đặt bánh.</p>}
      </section> : <form id={formId} className="design-form" noValidate onSubmit={review}>
        <div className="design-intro">
          <p>Thiết kế bánh theo sở thích của bạn. Góc Ngọt sẽ tiếp nhận yêu cầu và liên hệ để trao đổi chi tiết.</p>
        </div>
        <div className="design-grid">
          <section className="design-group design-selection">
            <h3><span>01</span> Lựa chọn chiếc bánh</h3>
            {choices('type', 'Loại bánh', customCakeOptions.types)}
            {choices('size', 'Kích thước', customCakeOptions.sizes)}
            {choices('flavor', 'Hương vị', customCakeOptions.flavors)}
          </section>
          <section className="design-group design-personal">
            <h3><span>02</span> Tạo dấu ấn riêng</h3>
            <fieldset className="design-palette">
              <legend>Màu chủ đạo</legend>
              <div>
                {designColors.map(([name, color]) => <button key={color} type="button" title={name} aria-label={name}
                  aria-pressed={draft.color.toLowerCase() === color} style={{ backgroundColor: color }} onClick={() => update('color', color)}>
                  <DesignIcon path={checkIcon} />
                </button>)}
                <label className="design-custom-color">Màu khác
                  <input type="color" value={draft.color} onChange={event => update('color', event.target.value)} />
                </label>
              </div>
              <small>{colorName}</small>
            </fieldset>
            <label className="design-field">
              <span>Thông điệp trên bánh <small>{draft.inscription.length}/100</small></span>
              <textarea rows={2} maxLength={100} value={draft.inscription}
                onChange={event => update('inscription', event.target.value)} placeholder="Ví dụ: Chúc mừng sinh nhật An!" />
            </label>
            <div className="design-field">
              <span>Ảnh mẫu tham khảo</span>
              <input ref={imageInput} className="sr-only" type="file" tabIndex={-1} aria-label="Ảnh mẫu tham khảo"
                accept="image/jpeg,image/png,image/webp" onChange={event => {
                  changeImage(event.target.files?.[0])
                  event.target.value = ''
                }} />
              {draft.image && <figure className="design-preview">
                <img src={imageSrc(draft.image)} alt="Ảnh mẫu thiết kế" />
                <figcaption>{draft.image.name} <small>{imageSize(draft.image)} KB</small></figcaption>
                <button className="button button-outline" type="button" onClick={() => {
                  imageVersion.current += 1
                  setReadingImage(false)
                  setImageError('')
                  update('image', null)
                }}>Xóa ảnh</button>
              </figure>}
              <button className="design-upload" type="button" data-dragging={dragging}
                onDragOver={event => { event.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={event => { event.preventDefault(); setDragging(false); changeImage(event.dataTransfer.files[0]) }}
                onClick={() => imageInput.current?.click()}>
                <DesignIcon path={uploadIcon} />
                <span>{readingImage ? 'Đang xử lý ảnh…' : draft.image ? 'Thay đổi ảnh' : 'Thêm ảnh mẫu thiết kế'}
                  <small>JPG, PNG hoặc WebP · tối đa 400 KB sau xử lý</small></span>
              </button>
              {imageError && <p className="form-error" role="alert">{imageError}</p>}
            </div>
          </section>
          <section className="design-group design-pickup">
            <h3><span>03</span> Thời gian nhận bánh</h3>
            <label className="design-field">
              <span>Ngày nhận bánh <span aria-hidden="true">*</span></span>
              <input type="date" name="pickupDate" required min={vietnamToday()} value={draft.pickupDate}
                aria-invalid={Boolean(attempted && errors.pickupDate)}
                aria-describedby={attempted && errors.pickupDate ? `${formId}-pickupDate` : undefined}
                onChange={event => update('pickupDate', event.target.value)} />
            </label>
            {draft.pickupDate && !errors.pickupDate && <small>{dateLabel(draft.pickupDate)}</small>}
            {fieldError('pickupDate')}
          </section>
        </div>
      </form>}
    </div>
    <footer className="design-footer">
      {confirmation ? <button className="button button-primary" type="button" onClick={onClose}>Tiếp tục mua sắm</button>
        : reviewing ? <>
          <button className="button button-outline" type="button" disabled={submitting}
            onClick={() => { setError(''); setReviewing(false) }}>Chỉnh sửa yêu cầu</button>
          <button className="button button-primary" type="button" disabled={!supported || submitting} onClick={submit}>
            {submitting ? 'Đang gửi yêu cầu…' : signedIn ? 'Gửi yêu cầu' : 'Đăng nhập để gửi'}
          </button>
        </> : <>
          <small>* Thông tin bắt buộc</small>
          <button className="button button-primary" type="submit" form={formId} disabled={readingImage}>Xem lại yêu cầu →</button>
        </>}
    </footer>
  </ShopDialog>
}

function OfferPhoto({ cake }) {
  return <span className="shop-offer-photo" aria-hidden="true">
    {cake.imageUrl ? <img src={cake.imageUrl} alt="" /> : <DesignIcon path={typeIcons[0]} />}
  </span>
}

export function PromotionsDialog({ cakes, formatPrice, supported, couponCode, notice, onClose, onSelect, onAdd, onAddCombo, onChooseCode }) {
  const [copyFeedback, setCopyFeedback] = useState('')
  const today = vietnamToday()
  const byId = new Map(cakes.map(cake => [String(cake.id), cake]))
  const saleItems = Object.keys(saleRates).map(id => byId.get(id)).filter(Boolean)
  const combo = sweetCombo?.cakeIds.map(id => byId.get(id)) ?? []
  const comboAvailable = combo.length > 0 && combo.every(Boolean)
  const comboTotal = comboAvailable ? combo.reduce((total, cake) => total + Number(cake.price), 0) : 0

  return (
    <ShopDialog title={<><span>Sweet <em>Offers</em></span><small>Khuyến mãi và ưu đãi dành cho bạn</small></>}
      className="promotions-dialog" onClose={onClose}>
      <div className="offers-content">
        {!supported && <p className="offers-note">Giá khuyến mãi dùng để xem trước. Giỏ hàng hiện tính giá thường.</p>}
        {notice && <p className="form-error" role="alert">{notice}</p>}
        <section className="shop-promo-section">
          <h3>Bánh đang giảm giá</h3>
          {saleItems.length ? (
            <div className="shop-promo-grid">
              {saleItems.map(cake => {
                const price = quoteOffers([{ id: cake.id, price: cake.price, quantity: 1 }])
                const soldOut = Number(cake.stock) <= 0
                return (
                <article className="shop-promo-card" key={cake.id}>
                  <OfferPhoto cake={cake} />
                  <div className="offers-product-copy">
                    <small className="offers-accent">Giảm {saleRates[cake.id]}%</small>
                    <strong>{cake.name}</strong>
                    <span className="shop-promo-price"><s>{formatPrice(price.subtotal)}</s> {formatPrice(price.subtotal - price.saleDiscount)}</span>
                    <small className="offers-saving">Tiết kiệm {formatPrice(price.saleDiscount)}</small>
                  </div>
                  <button className="button button-primary" type="button" onClick={() => supported ? onAdd(cake) : onSelect(cake)} disabled={supported && soldOut}>
                    {supported ? soldOut ? 'Hết hàng' : 'Thêm vào giỏ' : 'Xem bánh'}
                  </button>
                </article>
                )
              })}
            </div>
          ) : <p className="shop-status">Chưa có bánh giảm giá trong danh mục.</p>}
        </section>

        {sweetCombo && (
          <section className="shop-promo-section">
            <h3>Combo bánh ngọt</h3>
            {comboAvailable ? (
              <article className="shop-combo">
                <div className="shop-combo-photos">{combo.map(cake => <OfferPhoto key={cake.id} cake={cake} />)}</div>
                <div><strong>{sweetCombo.name}</strong><p>{combo.map(cake => cake.name).join(' + ')}</p>
                  <span className="shop-promo-price"><s>{formatPrice(comboTotal)}</s> {formatPrice(comboTotal - Math.floor(comboTotal * sweetCombo.percent / 100))}</span>
                </div>
                <button className="button button-primary" type="button" disabled={!supported || combo.some(cake => Number(cake.stock) <= 0)} onClick={() => onAddCombo(combo)}>Thêm combo</button>
              </article>
            ) : <p className="shop-status">Combo hiện chưa có đủ bánh.</p>}
          </section>
        )}

        <section className="shop-promo-section" aria-labelledby="offers-vouchers-title">
          <h3 id="offers-vouchers-title">Voucher và ưu đãi</h3>
          <div className="shop-promo-grid">
          {shopCoupons.map(coupon => {
            const active = isCouponActive(coupon, today)
            const state = active ? 'Đang diễn ra' : today < coupon.from ? 'Sắp diễn ra' : 'Đã kết thúc'
            return (
              <section className="shop-code-card" data-seasonal={Boolean(coupon.from || coupon.to)} key={coupon.code}>
                <strong className="offers-discount">{coupon.percent}%</strong>
                <h4>{coupon.label}</h4>
                <div className="offers-voucher-meta">
                  {(coupon.from || coupon.to) && <span>{[coupon.from, coupon.to].filter(Boolean).map(dateLabel).join(' – ')}</span>}
                  <span>{state}</span>
                </div>
                <div className="offers-voucher-actions">
                  <strong>{coupon.code}</strong>
                  <button className="button button-outline" type="button" aria-label={`Sao chép mã ${coupon.code}`}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(coupon.code)
                        setCopyFeedback(`Đã sao chép mã ${coupon.code}.`)
                      } catch {
                        setCopyFeedback(`Hãy chọn và sao chép mã ${coupon.code}.`)
                      }
                    }}>Sao chép</button>
                  {active && <button className="button button-primary" type="button" disabled={!supported || couponCode === coupon.code}
                    onClick={() => onChooseCode(coupon.code)}>{couponCode === coupon.code ? 'Đã chọn' : 'Dùng mã'}</button>}
                </div>
              </section>
            )
          })}
          </div>
          <span className="offers-copy-feedback" role="status">{copyFeedback}</span>
        </section>
        <p className="offers-note">Ưu đãi thuộc chương trình thử nghiệm của website đồ án.</p>
      </div>
    </ShopDialog>
  )
}
