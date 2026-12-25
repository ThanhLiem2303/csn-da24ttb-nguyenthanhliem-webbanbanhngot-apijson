import { useEffect, useRef, useState } from 'react'
import { ProductReviews, ReviewRating } from '../reviews/ProductReviews.jsx'

const noteLimit = 200
const tabs = [['description', 'Mô tả'], ['ingredients', 'Thành phần'], ['reviews', 'Đánh giá']]

export default function ProductDetails({
  cake, available, favoriteButton, favoriteToast, formatPrice, onAdd, onClose,
  reviewSummary, reviewsSupported, loadReviews,
}) {
  const dialog = useRef(null)
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  const [activeTab, setActiveTab] = useState('description')
  const selectedQuantity = Math.min(quantity, available)
  const ingredients = Array.isArray(cake.ingredients) ? cake.ingredients : []
  const chilled = ['Bánh kem', 'Bánh mousse', 'Pudding', 'Bánh su'].includes(cake.category) ||
    ingredients.some(ingredient => /kem tươi/i.test(ingredient))
  const storage = cake.storage || (chilled
    ? 'Giữ lạnh và làm theo hướng dẫn trên bao bì.'
    : 'Đậy kín và làm theo hướng dẫn trên bao bì.')

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  function moveTab(event, index) {
    const last = tabs.length - 1
    const next = { ArrowLeft: (index + last) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setActiveTab(tabs[next][0])
    event.currentTarget.parentElement.children[next].focus()
  }

  function submit(event) {
    event.preventDefault()
    if (selectedQuantity > 0 && onAdd(cake, selectedQuantity, note)) onClose()
  }

  return (
    <dialog
      className="modal-card product-modal"
      aria-labelledby="product-modal-title"
      ref={dialog}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <form className="product-modal-layout" onSubmit={submit}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Đóng chi tiết sản phẩm">×</button>
        <div className="product-modal-scroll">
          <div className="modal-cake-visual">
            {cake.imageUrl ? <img src={cake.imageUrl} alt={cake.name} /> : <span aria-hidden="true">{cake.icon || '🍰'}</span>}
            <span className="product-modal-category">{cake.category || 'Bánh nhà làm'}</span>
            {favoriteButton}
          </div>

          <div className="product-modal-heading">
            <div>
              <h2 id="product-modal-title">{cake.name}</h2>
              <ReviewRating summary={reviewSummary} />
            </div>
            <span className="product-unit-price">{formatPrice(cake.price)} <small>/ chiếc</small></span>
          </div>

          <div className="product-quantity">
            <div>
              <strong>Số lượng</strong>
              <small>{available > 0 ? `Có thể thêm ${available} chiếc` : Number(cake.stock) > 0 ? 'Bạn đã thêm hết số lượng có sẵn' : 'Hiện đã hết hàng'}</small>
            </div>
            <div className="product-stepper" role="group" aria-label="Số lượng bánh">
              <button type="button" onClick={() => setQuantity(selectedQuantity - 1)} disabled={selectedQuantity <= 1} aria-label="Giảm số lượng">−</button>
              <output aria-live="polite" aria-label="Số lượng đã chọn">{selectedQuantity}</output>
              <button type="button" onClick={() => setQuantity(selectedQuantity + 1)} disabled={selectedQuantity >= available} aria-label="Tăng số lượng">+</button>
            </div>
          </div>

          <div className="product-detail-tabs" role="tablist" aria-label="Thông tin sản phẩm">
            {tabs.map(([id, label], index) => (
              <button key={id} id={"product-tab-" + id} type="button" role="tab" aria-selected={activeTab === id}
                aria-controls={"product-panel-" + id} tabIndex={activeTab === id ? 0 : -1}
                onClick={() => setActiveTab(id)} onKeyDown={event => moveTab(event, index)}>
                {label}{id === "reviews" && reviewSummary?.count > 0 ? " (" + reviewSummary.count + ")" : ""}
              </button>
            ))}
          </div>
          <div className="product-detail-panel" id="product-panel-description" role="tabpanel" aria-labelledby="product-tab-description" tabIndex={0} hidden={activeTab !== "description"}>
            <section className="product-modal-section">
              <h3>Hương vị</h3>
              <p>{cake.detailDescription || cake.description}</p>
            </section>

            <dl className="product-specs">
              <div><dt>Kích thước</dt><dd>{cake.size || 'Bán theo chiếc. Hỏi tiệm để biết kích thước.'}</dd></div>
              <div><dt>Bảo quản</dt><dd>{storage}</dd></div>
            </dl>
          </div>
          <div className="product-detail-panel" id="product-panel-ingredients" role="tabpanel" aria-labelledby="product-tab-ingredients" tabIndex={0} hidden={activeTab !== "ingredients"}>
            {ingredients.length > 0 ? (
              <section className="product-modal-section ingredients">
                <h3>Thành phần</h3>
                <ul className="ingredient-list">{ingredients.map((ingredient, index) => <li key={index}>{ingredient}</li>)}</ul>
                <small>Thành phần và cách làm mang tính minh họa cho đồ án. Thông tin dị ứng chưa được xác minh.</small>
              </section>
            ) : <p className="review-empty">Tiệm đang cập nhật thông tin thành phần.</p>}
            {Array.isArray(cake.preparationSteps) && cake.preparationSteps.length > 0 && (
              <details className="product-preparation">
                <summary>Cách làm bánh</summary>
                <ol>{cake.preparationSteps.map((step, index) => <li key={index}>{step}</li>)}</ol>
              </details>
            )}
          </div>
          <div id="product-panel-reviews" role="tabpanel" aria-labelledby="product-tab-reviews" tabIndex={0} hidden={activeTab !== "reviews"}>
            {activeTab === "reviews" && <ProductReviews cakeId={cake.id} supported={reviewsSupported} loadReviews={loadReviews} />}
          </div>

          <div className="product-note">
            <label htmlFor="product-order-note">Ghi chú đặt bánh <span>(không bắt buộc)</span></label>
            <textarea
              id="product-order-note"
              value={note}
              onChange={event => setNote(event.target.value)}
              placeholder="Ví dụ: Ghi lời chúc trên hộp bánh"
              maxLength={noteLimit}
              disabled={!available}
              rows={3}
            />
            <small>{note.length}/{noteLimit} ký tự</small>
          </div>
        </div>

        <footer className="product-modal-footer">
          <div><small>Tạm tính</small><strong aria-live="polite">{formatPrice(Number(cake.price) * selectedQuantity)}</strong></div>
          <button type="submit" className="button button-primary" disabled={!available}>
            {available ? 'Thêm vào giỏ' : Number(cake.stock) > 0 ? 'Đã đủ số lượng' : 'Hết hàng'}
          </button>
        </footer>
      </form>
      {favoriteToast}
    </dialog>
  )
}
