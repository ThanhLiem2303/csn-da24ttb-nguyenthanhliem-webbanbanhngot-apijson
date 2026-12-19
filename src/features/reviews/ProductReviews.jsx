import { useEffect, useState } from 'react'
import { ShopDialog } from '../../components/shop-actions/ShopActions.jsx'
import { formatRating, ratingLevels, reviewTextLimit } from '../../reviewData.js'
import './Reviews.css'

export function ReviewStars({ rating }) {
  const fill = Math.max(0, Math.min(100, Number(rating) * 20))
  return <span className="review-stars" style={{ '--star-fill': `${fill}%` }} aria-hidden="true">★★★★★</span>
}

export function ReviewRating({ summary }) {
  if (!summary?.count) return <div className="product-rating product-rating-empty">Chưa có đánh giá</div>
  const average = formatRating(summary.average)
  return (
    <div className="product-rating">
      <ReviewStars rating={summary.average} />
      <strong aria-label={`${average} trên 5 sao`}>{average}</strong>
      <span>({summary.count} đánh giá)</span>
    </div>
  )
}

const reviewDate = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' })

export function ReviewDate({ value }) {
  const time = Date.parse(value)
  return Number.isFinite(time) ? <time dateTime={value}>{reviewDate.format(time)}</time> : null
}

export function ProductReviews({ cakeId, supported, loadReviews }) {
  const [result, setResult] = useState(null)
  const [filter, setFilter] = useState(0)
  const [limit, setLimit] = useState(5)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!supported) return
    const controller = new AbortController()
    loadReviews(cakeId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult(data) })
      .catch(error => { if (!controller.signal.aborted) setResult({ error: error.message }) })
    return () => controller.abort()
  }, [cakeId, supported, loadReviews, reload])

  if (!supported) return <p className="review-empty">Chưa có đánh giá cho món bánh này.</p>
  if (!result) return <p className="review-empty" role="status">Đang tải đánh giá…</p>
  if (result.error) return (
    <div className="review-empty">
      <p role="alert">Chưa tải được đánh giá.</p>
      <button type="button" className="button button-outline" onClick={() => { setResult(null); setReload(value => value + 1) }}>Thử lại</button>
    </div>
  )

  const { reviews, summary } = result
  if (!summary.count) return <p className="review-empty">Chưa có đánh giá cho món bánh này.</p>
  const matched = filter ? reviews.filter(review => review.rating === filter) : reviews
  return (
    <div className="product-reviews">
      <div className="review-overview">
        <div className="review-average">
          <div><strong>{formatRating(summary.average)}</strong><small>/5</small></div>
          <ReviewStars rating={summary.average} />
          <span>{summary.count} lượt đánh giá</span>
        </div>
        <div className="review-distribution" aria-label="Phân bố theo số sao">
          {ratingLevels.map(rating => {
            const count = summary.distribution[rating - 1]
            return <div key={rating}><span>{rating} ★</span><meter min="0" max={summary.count} value={count} aria-label={`${rating} sao`}>{count}</meter><span>{count}</span></div>
          })}
        </div>
      </div>
      <div className="review-filters" aria-label="Lọc đánh giá theo sao">
        {[0, ...ratingLevels].map(rating => (
          <button key={rating} type="button" aria-pressed={rating === filter} onClick={() => { setFilter(rating); setLimit(5) }}>
            {rating ? `${rating} ★` : 'Tất cả'}
          </button>
        ))}
      </div>
      {!matched.length && <p className="review-empty">Chưa có đánh giá ở mức sao này.</p>}
      <ul className="product-review-list">
        {matched.slice(0, limit).map(review => (
          <li key={review.id}>
            <div className="review-byline">
              <span className="review-avatar" aria-hidden="true">♙</span>
              <div><strong>{review.author}</strong><small className="review-verified">✓ Đã mua hàng</small></div>
              <ReviewDate value={review.createdAt} />
            </div>
            <div className="review-score" aria-label={`${review.rating} trên 5 sao`}><ReviewStars rating={review.rating} /></div>
            {review.comment && <p>{review.comment}</p>}
            {review.reply && <div className="review-reply"><strong>Phản hồi từ Góc Ngọt Bakery</strong><p>{review.reply.text}</p></div>}
          </li>
        ))}
      </ul>
      {limit < matched.length && <button type="button" className="button button-outline" onClick={() => setLimit(value => value + 5)}>Xem thêm đánh giá</button>}
    </div>
  )
}

export function ReviewFormDialog({ order, onSubmit, onClose }) {
  const eligible = new Set(order.reviewableCakeIds)
  const products = [...new Map(order.items.filter(item => eligible.has(String(item.cakeId))).map(item => [String(item.cakeId),item])).values()]
  const [cakeId, setCakeId] = useState(() => String(products[0]?.cakeId || ''))
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const close = () => { if (!saving) onClose() }

  async function submit(event) {
    event.preventDefault()
    if (!cakeId || !rating || saving) return
    setSaving(true)
    setError('')
    try {
      await onSubmit(order.id, { cakeId, rating, comment })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ShopDialog title="Đánh giá sản phẩm" className="review-form-dialog" onClose={close} closeDisabled={saving}>
      <form className="review-form" onSubmit={submit}>
        <label>Món bánh
          <select value={cakeId} onChange={event => setCakeId(event.target.value)} disabled={saving}>
            {products.map(item => <option key={item.cakeId} value={item.cakeId}>{item.name}</option>)}
          </select>
        </label>
        <fieldset disabled={saving}>
          <legend>Bạn chấm bánh bao nhiêu sao?</legend>
          <div className="review-star-picker">
            {[...ratingLevels].reverse().map(star => (
              <label key={star}>
                <input type="radio" name="product-rating" checked={rating === star} onChange={() => setRating(star)} value={star} required aria-label={`${star} sao`} />
                <span aria-hidden="true">{star <= rating ? '★' : '☆'}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>Nhận xét <small>(không bắt buộc)</small>
          <textarea value={comment} onChange={event => setComment(event.target.value)} maxLength={reviewTextLimit} rows="4" disabled={saving} placeholder="Bạn thấy bánh thế nào?" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="customer-order-actions">
          <button type="button" className="button button-outline" onClick={close} disabled={saving}>Quay lại</button>
          <button type="submit" className="button button-primary" disabled={saving || !rating || !cakeId}>{saving ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
        </div>
      </form>
    </ShopDialog>
  )
}
