import { useEffect, useState } from 'react'
import { ReviewDate, ReviewStars } from '../../features/reviews/ProductReviews.jsx'
import { formatRating, ratingLevels, reviewTextLimit, summarizeReviews } from '../../reviewData.js'

export default function AdminReviews({ supported, loadReviews, updateReview, normalizeSearchText, targetId }) {
  const [data, setData] = useState(null)
  const [query, setQuery] = useState('')
  const [stars, setStars] = useState('')
  const [visibility, setVisibility] = useState('')
  const [reload, setReload] = useState(0)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [limit, setLimit] = useState(10)

  useEffect(() => {
    if (!supported) return
    const controller = new AbortController()
    loadReviews(controller.signal)
      .then(reviews => { if (!controller.signal.aborted) setData({ reviews }) })
      .catch(error => { if (!controller.signal.aborted) setData({ error: error.message }) })
    return () => controller.abort()
  }, [supported, loadReviews, reload])

  const reviews = data?.reviews || []
  const visible = reviews.filter(review => !review.hidden)
  const summary = summarizeReviews(visible)
  const term = normalizeSearchText(query.trim())
  const matched = reviews.filter(review =>
    (!stars || Number(stars) === review.rating) &&
    (!visibility || (visibility === 'hidden') === review.hidden) &&
    (!term || normalizeSearchText([review.customerName,review.cakeName,review.comment].join(' ')).includes(term))
  ).sort((a, b) => Number(b.id === targetId) - Number(a.id === targetId))

  async function save(id, action, body) {
    if (saving) return
    setSaving(id)
    setError('')
    setNotice('')
    try {
      const { review } = await updateReview(id, action, body)
      setData(current => ({ reviews: current.reviews.map(item => item.id === id ? review : item) }))
      if (action === 'reply') setEditing(null)
      setNotice(action === 'reply' ? 'Đã lưu phản hồi.' : review.hidden ? 'Đã ẩn đánh giá.' : 'Đã hiển thị lại đánh giá.')
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSaving('')
    }
  }

  return (
    <div className="admin-store-content admin-reviews">
      <div className="admin-store-toolbar">
        <h3 id="admin-store-section-title">Quản lý đánh giá</h3>
        {supported && <button type="button" className="button button-outline" disabled={!data || !!saving} onClick={() => { setData(null); setReload(value => value + 1) }}>Làm mới</button>}
      </div>
      {!supported ? <p className="review-empty">Máy chủ hiện tại chưa hỗ trợ đánh giá sản phẩm.</p> :
        <>
          <dl className="admin-overview-metrics">
            <div><dt>Tổng đánh giá</dt><dd>{data?.reviews ? reviews.length : '—'}</dd></div>
            <div><dt>Điểm trung bình công khai</dt><dd>{summary.count ? `${formatRating(summary.average)} ★` : '—'}</dd></div>
            <div><dt>Đã ẩn</dt><dd>{data?.reviews ? reviews.length - visible.length : '—'}</dd></div>
          </dl>
          <div className="admin-review-filters">
            <label>Tìm đánh giá<input type="search" value={query} onChange={event => { setQuery(event.target.value); setLimit(10) }} placeholder="Khách hàng, bánh hoặc nhận xét" /></label>
            <label>Số sao<select value={stars} onChange={event => { setStars(event.target.value); setLimit(10) }}><option value="">Tất cả</option>{ratingLevels.map(rating => <option key={rating} value={rating}>{rating} sao</option>)}</select></label>
            <label>Trạng thái<select value={visibility} onChange={event => { setVisibility(event.target.value); setLimit(10) }}><option value="">Tất cả</option><option value="visible">Hiển thị</option><option value="hidden">Đã ẩn</option></select></label>
          </div>
          {!data && <p className="review-empty" role="status">Đang tải đánh giá…</p>}
          {(data?.error || error) && <p className="form-error" role="alert">{error || data.error}</p>}
          {notice && <p className="customer-order-notice" role="status">{notice}</p>}
          {data?.reviews && !matched.length && <p className="review-empty">{reviews.length ? 'Không tìm thấy đánh giá phù hợp.' : 'Chưa có đánh giá nào.'}</p>}
          {matched.length > 0 && (
            <ul className="admin-review-list">
              {matched.slice(0, limit).map(review => (
                <li key={review.id} data-notification-target={review.id === targetId || undefined}>
                  <div className="admin-review-heading">
                    <div><strong>{review.customerName}</strong><small>{review.cakeName}</small></div>
                    <div><ReviewStars rating={review.rating} /><span> {review.rating}/5</span></div>
                    <span className="review-visibility" data-hidden={review.hidden}>{review.hidden ? 'Đã ẩn' : 'Hiển thị'}</span>
                    <ReviewDate value={review.createdAt} />
                  </div>
                  {review.comment && <p>{review.comment}</p>}
                  {review.reply && <div className="review-reply"><strong>Phản hồi của tiệm</strong><p>{review.reply.text}</p></div>}
                  {editing?.id === review.id ? (
                    <form className="review-form" onSubmit={event => { event.preventDefault(); if (editing.text.trim()) save(review.id, 'reply', { reply: editing.text }) }}>
                      <label>Phản hồi<textarea value={editing.text} maxLength={reviewTextLimit} rows="3" onChange={event => setEditing({ id: review.id, text: event.target.value })} required disabled={!!saving} /></label>
                      <div className="customer-order-actions">
                        <button type="button" className="button button-outline" onClick={() => setEditing(null)} disabled={!!saving}>Hủy</button>
                        <button type="submit" className="button button-primary" disabled={!!saving || !editing.text.trim()}>Lưu phản hồi</button>
                      </div>
                    </form>
                  ) : (
                    <div className="customer-order-actions">
                      <button type="button" className="button button-outline" onClick={() => save(review.id, 'visibility', { hidden: !review.hidden })} disabled={!!saving}>{review.hidden ? 'Hiển thị lại' : 'Ẩn đánh giá'}</button>
                      <button type="button" className="button button-outline" onClick={() => setEditing({ id: review.id, text: review.reply?.text || '' })} disabled={!!saving}>{review.reply ? 'Sửa phản hồi' : 'Phản hồi'}</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {limit < matched.length && <button type="button" className="button button-outline" onClick={() => setLimit(value => value + 10)}>Xem thêm</button>}
        </>}
    </div>
  )
}
