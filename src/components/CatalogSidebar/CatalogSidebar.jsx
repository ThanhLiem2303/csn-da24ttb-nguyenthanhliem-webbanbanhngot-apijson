import { useState } from 'react'

const initialCategoryCount = 5
const pricePresets = [
  ['Dưới 50k', '', '49999'],
  ['50–100k', '50000', '100000'],
  ['Trên 100k', '100001', ''],
]

function FilterIcon({ type }) {
  return (
    <svg className="catalog-filter-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {type === 'price' && (
        <>
          <path d="M3.5 4h7l9.2 9.1a1.7 1.7 0 0 1 0 2.4l-4.7 4.7a1.7 1.7 0 0 1-2.4 0L3.5 11V4Z" />
          <circle cx="7.6" cy="8" r="1.2" />
        </>
      )}
      {type === 'sort' && <path d="M7 4v15m-3-3 3 3 3-3M17 20V5m-3 3 3-3 3 3" />}
      {type === 'status' && (
        <>
          <path d="m3.5 7.5 8-4.5 8 4.5v5m-16-5v9l8 4.5m-8-13.5 8 4.5 8-4.5m-8 4.5v9m-4-15.8 8 4.5" />
          <path d="m15 17.5 2.2 2.2 4.2-4.2" />
        </>
      )}
    </svg>
  )
}

export default function CatalogSidebar({ open, onToggle, filters, onApply, onReset, cakes, categories, sortOptions, offersEnabled, formatPrice }) {
  const [editor, setEditor] = useState({ source: filters, draft: filters })
  const [showCategories, setShowCategories] = useState(false)
  const [priceError, setPriceError] = useState('')
  const draft = editor.source === filters ? editor.draft : filters
  const categoryTotals = new Map()
  let ceiling = 500000
  for (const cake of cakes) {
    categoryTotals.set(cake.category, (categoryTotals.get(cake.category) || 0) + 1)
    ceiling = Math.max(ceiling, Math.ceil((Number(cake.price) || 0) / 1000) * 1000)
  }

  const activeCategoryIndex = categories.indexOf(draft.category)
  const visibleCategories = showCategories
    ? categories
    : categories.filter((category, index) => index < initialCategoryCount || index === activeCategoryIndex)
  const lower = Math.max(0, Math.min(ceiling, Number(draft.minimumPrice || 0)))
  const upper = Math.max(0, Math.min(ceiling, Number(draft.maximumPrice || ceiling)))
  const rangeStart = Math.min(lower, upper)
  const rangeEnd = Math.max(lower, upper)

  function patch(changes) {
    setEditor(current => ({
      source: filters,
      draft: { ...(current.source === filters ? current.draft : filters), ...changes },
    }))
    setPriceError('')
  }

  function reset() {
    setPriceError('')
    onReset()
  }

  function apply(event) {
    event.preventDefault()
    if (draft.minimumPrice !== '' && draft.maximumPrice !== '' &&
        Number(draft.minimumPrice) > Number(draft.maximumPrice)) {
      setPriceError('Giá từ phải nhỏ hơn hoặc bằng giá đến.')
      return
    }
    onApply({ ...draft, keyword: draft.keyword.trim() })
  }

  return (
    <aside className={`catalog-sidebar catalog-filter-panel${open ? '' : ' is-collapsed'}`} id="catalog-categories" aria-label="Bộ lọc sản phẩm">
      <div className="catalog-filter-heading">
        <button className="catalog-filter-toggle" type="button" aria-expanded={open} aria-controls="catalog-sidebar-content" onClick={onToggle}>
          <svg className="catalog-filter-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M4 8h5m4 0h7M4 16h9m4 0h3" />
            <circle cx="11" cy="8" r="2" />
            <circle cx="15" cy="16" r="2" />
          </svg>
          <span className="catalog-filter-heading-text">Bộ lọc sản phẩm</span>
          <span className="catalog-filter-arrow" aria-hidden="true" />
        </button>
        {open && <button className="catalog-filter-reset" type="button" onClick={reset}>Đặt lại</button>}
      </div>

      <form className="catalog-filter-form" id="catalog-sidebar-content" hidden={!open} onSubmit={apply}>
        <label className="catalog-filter-search">
          <span className="cake-search-icon" aria-hidden="true" />
          <input type="search" value={draft.keyword} onChange={event => patch({ keyword: event.target.value })}
            aria-label="Tìm tên bánh trong bộ lọc" placeholder="Tìm tên bánh…" />
        </label>

        <section className="catalog-filter-section" aria-labelledby="catalog-filter-categories-title">
          <h3 id="catalog-filter-categories-title"><span aria-hidden="true">▦</span>Danh mục bánh</h3>
          <div className="catalog-category-list" id="catalog-category-list">
            {[['', 'Tất cả', cakes.length], ...visibleCategories.map(category => [category, category, categoryTotals.get(category)])].map(([value, label, count]) => (
              <button type="button" key={value} aria-pressed={draft.category === value} onClick={() => patch({ category: value })}>
                <span>{label}</span><small>{count}</small>
              </button>
            ))}
          </div>
          {categories.length > initialCategoryCount && (
            <button className="catalog-filter-more" type="button" aria-expanded={showCategories} aria-controls="catalog-category-list" onClick={() => setShowCategories(previous => !previous)}>
              {showCategories ? 'Thu gọn danh mục' : 'Xem thêm danh mục'} <span className="catalog-filter-arrow" aria-hidden="true" />
            </button>
          )}
        </section>

        <section className="catalog-filter-section" aria-labelledby="catalog-filter-price-title">
          <h3 id="catalog-filter-price-title"><FilterIcon type="price" />Khoảng giá</h3>
          <div className="catalog-price-slider" data-active={Boolean(draft.minimumPrice !== '' || draft.maximumPrice !== '')}
            style={{ '--range-start': `${rangeStart / ceiling * 100}%`, '--range-end': `${rangeEnd / ceiling * 100}%` }}>
            <input type="range" min="0" max={ceiling} step="1000" value={rangeStart} aria-label="Kéo giá từ" aria-valuetext={formatPrice(rangeStart)}
              onChange={event => patch({ minimumPrice: String(Math.min(Number(event.target.value), rangeEnd)) })} />
            <input type="range" min="0" max={ceiling} step="1000" value={rangeEnd} aria-label="Kéo giá đến" aria-valuetext={formatPrice(rangeEnd)}
              onChange={event => patch({ maximumPrice: String(Math.max(Number(event.target.value), rangeStart)) })} />
          </div>
          <div className="catalog-price-fields">
            {[
              ['minimumPrice', 'Từ', 0],
              ['maximumPrice', 'Đến', ceiling],
            ].map(([key, label, fallback]) => (
              <label key={key}>
                <span>{label}</span>
                <span className="catalog-price-value">
                  <span className="catalog-price-display" aria-hidden="true">{formatPrice(draft[key] || fallback)}</span>
                  <input type="number" min="0" step="1" inputMode="numeric" value={draft[key]} placeholder={String(fallback)}
                    aria-label={`Giá ${label.toLocaleLowerCase('vi-VN')} (đ)`} onChange={event => patch({ [key]: event.target.value })} />
                </span>
              </label>
            ))}
          </div>
          {priceError && editor.source === filters && <p className="form-error" role="alert">{priceError}</p>}
          <div className="catalog-price-presets">
            <span>Lọc nhanh</span>
            {pricePresets.map(([label, minimumPrice, maximumPrice]) => {
              const selected = draft.minimumPrice === minimumPrice && draft.maximumPrice === maximumPrice
              return <button type="button" key={label} aria-pressed={selected} onClick={() => patch(selected
                ? { minimumPrice: '', maximumPrice: '' }
                : { minimumPrice, maximumPrice })}>{label}</button>
            })}
          </div>
        </section>

        <section className="catalog-filter-section catalog-status-options" aria-labelledby="catalog-filter-status-title">
          <h3 id="catalog-filter-status-title"><FilterIcon type="status" />Trạng thái sản phẩm</h3>
          <label><input type="checkbox" checked={draft.onlyInStock} onChange={event => patch({ onlyInStock: event.target.checked })} />
            <span>Chỉ hiện bánh còn hàng</span></label>
          <label><input type="checkbox" checked={draft.onlyOnSale} onChange={event => patch({ onlyOnSale: event.target.checked })} />
            <span>Đang khuyến mãi</span></label>
          {draft.onlyOnSale && !offersEnabled && <small>Đang lọc ưu đãi thử nghiệm.</small>}
        </section>

        <section className="catalog-filter-section" aria-labelledby="catalog-filter-sort-title">
          <h3 id="catalog-filter-sort-title"><FilterIcon type="sort" />Sắp xếp sản phẩm</h3>
          <div className="catalog-filter-select">
            <select value={draft.sortOrder} aria-labelledby="catalog-filter-sort-title" onChange={event => patch({ sortOrder: event.target.value })}>
              {sortOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            <span className="catalog-filter-arrow" aria-hidden="true" />
          </div>
        </section>
      </form>
      {open && (
        <div className="catalog-filter-footer">
          <button className="button button-primary" type="submit" form="catalog-sidebar-content">Áp dụng bộ lọc</button>
          <button className="catalog-filter-reset" type="button" onClick={reset}>Xóa tất cả bộ lọc</button>
        </div>
      )}
    </aside>
  )
}
