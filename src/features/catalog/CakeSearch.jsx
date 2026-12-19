import { useEffect, useRef, useState } from 'react'

export default function CakeSearch({ initialQuery, suggestions, featured, findCakes, loading, error, formatPrice, onClose, onSelect, onApply }) {
  const dialog = useRef(null)
  const field = useRef(null)
  const [query, setQuery] = useState(initialQuery)
  const term = query.trim()
  const results = term ? findCakes(term) : featured

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    field.current.focus()
    return () => element.close()
  }, [])

  function search(event) {
    event.preventDefault()
    if (term && results.length && !loading && !error) onApply(term)
  }

  return (
    <dialog
      ref={dialog}
      className="modal-card cake-search-modal"
      aria-labelledby="cake-search-title"
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <form className="cake-search-content" onSubmit={search}>
        <div className="cake-search-header">
          <h2 id="cake-search-title">Tìm kiếm bánh ngọt</h2>
          <button type="button" onClick={onClose} aria-label="Đóng tìm kiếm">×</button>
        </div>
        <label className="cake-search-field">
          <span className="cake-search-icon" aria-hidden="true" />
          <input
            type="search"
            ref={field}
            value={query}
            onChange={event => setQuery(event.target.value)}
            aria-label="Tên bánh bạn muốn tìm"
            placeholder="Nhập tên bánh bạn muốn tìm..."
          />
        </label>

        {suggestions.length > 0 && (
          <div className="cake-search-suggestions">
            <p id="cake-search-suggestions-label">Tìm kiếm phổ biến</p>
            <div role="group" aria-labelledby="cake-search-suggestions-label">
              {suggestions.map(category => (
                <button key={category} type="button" aria-pressed={term === category} onClick={() => setQuery(category)}>
                  {category}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="cake-search-results">
          {loading || error || results.length === 0 ? (
            <p role="status">{loading ? 'Đang tải danh mục…' : error || 'Không tìm thấy bánh phù hợp.'}</p>
          ) : (
            <ul aria-label={term ? 'Kết quả tìm kiếm' : 'Bánh gợi ý'}>
              {results.slice(0, 8).map(cake => (
                <li key={cake.id}>
                  <button type="button" onClick={() => onSelect(cake)}>
                    <span className="cake-search-thumb" aria-hidden="true">
                      {cake.imageUrl ? <img src={cake.imageUrl} alt="" loading="lazy" /> : cake.icon || '🍰'}
                    </span>
                    <span className="cake-search-result-name">
                      <strong>{cake.name}</strong>
                      <span>{formatPrice(cake.price)}</span>
                    </span>
                    <span className="cake-search-chevron" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {term && results.length > 0 && !loading && !error && (
          <button className="button button-outline cake-search-apply" type="submit">
            Xem {results.length} kết quả trong danh mục
          </button>
        )}
      </form>
    </dialog>
  )
}
