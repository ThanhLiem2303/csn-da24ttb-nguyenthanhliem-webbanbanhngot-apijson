import { useEffect, useId, useRef, useState } from 'react'
import { customCakeOptions, isCouponActive, referenceImageLimit, saleRates, shopCoupons, sweetCombo, vietnamToday } from './shopOffers.js'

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

export function CustomCakeDialog({ draft, setDraft, supported, signedIn, onClose, onSignIn, onSubmit }) {
  const [readingImage, setReadingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const imageVersion = useRef(0)
  const imageInput = useRef(null)

  useEffect(() => () => { imageVersion.current += 1 }, [])

  function update(key, value) {
    setDraft(current => ({ ...current, [key]: value }))
  }

  async function changeImage(event) {
    const file = event.target.files?.[0]
    const version = ++imageVersion.current
    setImageError('')
    setReadingImage(false)
    update('image', null)
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > referenceImageLimit) {
      setImageError('Chọn ảnh JPG, PNG hoặc WebP tối đa 400 KB.')
      event.target.value = ''
      return
    }
    setReadingImage(true)
    try {
      const image = await readImage(file)
      if (version === imageVersion.current) update('image', image)
    } catch {
      if (version === imageVersion.current) setImageError('Không đọc được ảnh. Bạn có thể chọn lại.')
    } finally {
      if (version === imageVersion.current) setReadingImage(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!supported || readingImage || submitting) return
    if (!signedIn) {
      onSignIn()
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await onSubmit(draft)
      setConfirmation(result)
      setDraft(current => ({ ...current, pickupDate: '', inscription: '', image: null }))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ShopDialog title="Đặt bánh theo yêu cầu" className="custom-cake-dialog" onClose={() => { if (!submitting) onClose() }}>
      {confirmation ? (
        <div className="shop-confirmation" role="status">
          <h3>Tiệm đã nhận yêu cầu</h3>
          <p>Mã yêu cầu <strong>#{confirmation.id}</strong></p>
          <p>Tiệm sẽ liên hệ qua email để xác nhận mẫu bánh, giá và ngày nhận.</p>
          <button className="button button-outline" type="button" onClick={onClose}>Xong</button>
        </div>
      ) : (
        <form className="shop-request-form" onSubmit={submit}>
          <p>Chọn mẫu bánh theo ý bạn. Tiệm sẽ báo giá và xác nhận trước khi làm.</p>
          <div className="shop-form-grid">
            {[
              ['type', 'Loại bánh', customCakeOptions.types],
              ['size', 'Kích thước', customCakeOptions.sizes],
              ['flavor', 'Hương vị', customCakeOptions.flavors],
            ].map(([key, label, options]) => (
              <label key={key}>
                {label}
                <select required value={draft[key]} onChange={event => update(key, event.target.value)}>
                  <option value="">Chọn {label.toLocaleLowerCase('vi-VN')}</option>
                  {options.map(option => <option key={option}>{option}</option>)}
                </select>
              </label>
            ))}
            <label>
              Màu chủ đạo
              <span className="shop-color-field"><input type="color" value={draft.color} onChange={event => update('color', event.target.value)} /><span>{draft.color.toUpperCase()}</span></span>
            </label>
            <label>
              Ngày nhận bánh
              <input type="date" required min={vietnamToday()} value={draft.pickupDate} onChange={event => update('pickupDate', event.target.value)} />
            </label>
            <label className="shop-form-wide">
              Chữ trên bánh
              <textarea rows={2} maxLength={100} value={draft.inscription} onChange={event => update('inscription', event.target.value)} placeholder="Ví dụ: Chúc mừng sinh nhật An!" />
            </label>
            <label className="shop-form-wide shop-image-field">
              Ảnh mẫu tham khảo
              <small>Không bắt buộc · JPG, PNG hoặc WebP · tối đa 400 KB</small>
              <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={changeImage} />
            </label>
          </div>
          {draft.image && (
            <div className="shop-reference-preview">
              <img src={`data:${draft.image.type};base64,${draft.image.data}`} alt="Ảnh mẫu bánh đã chọn" />
              <span>{draft.image.name}</span>
              <button className="button button-outline" type="button" onClick={() => { imageInput.current.value = ''; update('image', null) }}>Gỡ ảnh</button>
            </div>
          )}
          {imageError && <p className="form-error" role="alert">{imageError}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!supported && <p className="shop-status" role="status">Bạn có thể chuẩn bị yêu cầu. Tính năng gửi sẽ mở khi máy chủ nhận đơn được cập nhật.</p>}
          <button className="button button-primary shop-submit" disabled={!supported || submitting || readingImage}>
            {submitting ? 'Đang gửi…' : signedIn ? 'Gửi yêu cầu' : 'Đăng nhập để gửi'}
          </button>
        </form>
      )}
    </ShopDialog>
  )
}

function OfferPhoto({ cake }) {
  return <span className="shop-offer-photo" aria-hidden="true">{cake.imageUrl ? <img src={cake.imageUrl} alt="" /> : cake.icon || '🍰'}</span>
}

export function PromotionsDialog({ cakes, formatPrice, supported, couponCode, notice, onClose, onSelect, onAdd, onAddCombo, onChooseCode }) {
  const byId = new Map(cakes.map(cake => [String(cake.id), cake]))
  const saleItems = Object.keys(saleRates).map(id => byId.get(id)).filter(Boolean)
  const combo = sweetCombo?.cakeIds.map(id => byId.get(id)) ?? []
  const comboAvailable = combo.length > 0 && combo.every(Boolean)
  const comboTotal = comboAvailable ? combo.reduce((total, cake) => total + Number(cake.price), 0) : 0

  return (
    <ShopDialog title="Khuyến mãi" className="promotions-dialog" onClose={onClose}>
      <p className="shop-status">Ưu đãi thử nghiệm{supported ? ' được tính trong đơn hàng demo.' : ' · Giá bên dưới dùng để xem trước. Giỏ hàng hiện tính giá thường.'}</p>
      {notice && <p className="form-error" role="alert">{notice}</p>}
      <section className="shop-promo-section">
        <h3>Bánh đang giảm giá</h3>
        {saleItems.length ? (
          <div className="shop-promo-grid">
            {saleItems.map(cake => (
              <article className="shop-promo-card" key={cake.id}>
                <OfferPhoto cake={cake} />
                <div>
                  <strong>{cake.name}</strong>
                  <span className="shop-promo-price"><s>{formatPrice(cake.price)}</s> {formatPrice(Number(cake.price) - Math.floor(Number(cake.price) * saleRates[cake.id] / 100))}</span>
                </div>
                <button className="button button-outline" type="button" onClick={() => supported ? onAdd(cake) : onSelect(cake)} disabled={supported && Number(cake.stock) <= 0}>
                  {supported ? 'Thêm vào giỏ' : 'Xem bánh'}
                </button>
              </article>
            ))}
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

      <div className="shop-promo-grid">
        {shopCoupons.map(coupon => {
          const active = isCouponActive(coupon)
          return (
            <section className="shop-code-card" key={coupon.code}>
              <h3>{coupon.from ? 'Ưu đãi dịp lễ' : 'Mã giảm giá'}</h3>
              <strong>{coupon.label} · giảm {coupon.percent}%</strong>
              <code>{coupon.code}</code>
              {coupon.from && <p>{coupon.from.split('-').reverse().join('/')} – {coupon.to.split('-').reverse().join('/')}</p>}
              <button className="button button-outline" type="button" disabled={!supported || !active || couponCode === coupon.code} onClick={() => onChooseCode(coupon.code)}>
                {couponCode === coupon.code ? 'Đã chọn' : active ? 'Dùng mã' : vietnamToday() < coupon.from ? 'Sắp diễn ra' : 'Đã kết thúc'}
              </button>
            </section>
          )
        })}
      </div>
    </ShopDialog>
  )
}

export function AdminCustomRequests({ loadRequests, targetId }) {
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    loadRequests(controller.signal)
      .then(requests => { if (!controller.signal.aborted) setResult({ requests }) })
      .catch(error => { if (!controller.signal.aborted) setResult({ error: error.message }) })
    return () => controller.abort()
  }, [loadRequests, reload])

  return (
    <div className="admin-store-content">
      <div className="admin-store-toolbar">
        <h3 id="admin-store-section-title">Yêu cầu đặt bánh</h3>
        <button className="button button-outline" type="button" disabled={!result} onClick={() => { setResult(null); setReload(value => value + 1) }}>Làm mới</button>
      </div>
      {!result && <p className="admin-store-empty" role="status">Đang tải yêu cầu…</p>}
      {result?.error && <p className="form-error" role="alert">{result.error}</p>}
      {result?.requests?.length === 0 && <p className="admin-store-empty">Chưa có yêu cầu đặt bánh.</p>}
      {result?.requests?.slice().reverse()
        .sort((a, b) => Number(b.id === targetId) - Number(a.id === targetId)).map(request => (
        <article className="admin-custom-request" key={request.id} data-notification-target={request.id === targetId || undefined}>
          <header>
            <strong>{request.type} · {request.size}</strong>
            <span>Nhận ngày {request.pickupDate.split('-').reverse().join('/')}</span>
          </header>
          <p>{request.customer.name} · {request.customer.email}</p>
          <p>Hương vị <strong>{request.flavor}</strong> · Màu <span className="shop-color-dot" style={{ background: request.color }} /> {request.color}</p>
          {request.inscription && <p>Chữ trên bánh <strong>{request.inscription}</strong></p>}
          {request.image && <img src={`data:${request.image.type};base64,${request.image.data}`} alt="Ảnh mẫu của khách" loading="lazy" />}
          <small>#{request.id}</small>
        </article>
      ))}
    </div>
  )
}
