import { useRef, useState } from 'react'
import { getStock, isLowStock } from '../../inventory.js'

const pageSize = 8
const stockOptions = [
  ['all', 'Tất cả'],
  ['in', 'Còn hàng'],
  ['low', 'Sắp hết'],
  ['out', 'Hết hàng'],
]

function CakeRow({ cake, sold, formatPrice, targeted }) {
  const stock = getStock(cake)
  const status = stock === 0 ? 'out' : isLowStock(cake) ? 'low' : 'in'
  const ingredients = Array.isArray(cake.ingredients) ? cake.ingredients : []
  const description = cake.detailDescription || cake.description

  return (
    <li>
      <details className="admin-catalog-card" open={targeted || undefined}>
        <summary>
          <span className="admin-catalog-product">
            <span className="admin-list-thumb" aria-hidden="true">
              {cake.imageUrl ? <img src={cake.imageUrl} alt="" loading="lazy" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 13h16v7H4zm2 0V9h12v4m-6-4V5" /></svg>}
            </span>
            <span>
              <strong>{cake.name}</strong>
              <small>{cake.category || 'Chưa phân loại'}</small>
            </span>
          </span>
          <span className="admin-catalog-price">
            <small>Giá bán</small>
            <strong>{formatPrice(cake.price)}</strong>
          </span>
          <span className="admin-catalog-sold">
            <small>Đã bán</small>
            <strong>{sold ?? '—'}</strong>
          </span>
          <span className="admin-catalog-inventory">
            <span className="admin-store-status" data-stock={status}>
              {status === 'out' ? 'Hết hàng' : status === 'low' ? `Sắp hết · ${stock}` : `Còn ${stock} chiếc`}
            </span>
          </span>
          <span className="admin-store-order-chevron" aria-hidden="true" />
        </summary>
        <div className="admin-catalog-detail">
          <p className="admin-catalog-code">Mã bánh <strong>#{cake.id}</strong></p>
          {description && <p>{description}</p>}
          {ingredients.length > 0 && (
            <div>
              <strong>Thành phần</strong>
              <ul>{ingredients.map((ingredient, index) => <li key={index}>{ingredient}</li>)}</ul>
            </div>
          )}
        </div>
      </details>
    </li>
  )
}

export default function AdminCatalog({
  cakes, salesCounts, filters, defaultFilters, setFilters, loading, error, refreshCatalog, formatPrice, normalizeSearchText, targetId,
}) {
  const [page, setPage] = useState(1)
  const heading = useRef(null)
  const query = normalizeSearchText(filters.query)
  const categories = [...new Set(cakes.map(cake => cake.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'))
  const counts = { all: cakes.length, in: 0, low: 0, out: 0 }
  const matching = cakes.filter(cake => {
    const stock = getStock(cake)
    const low = isLowStock(cake)
    if (stock > 0) counts.in += 1
    if (low) counts.low += 1
    if (stock === 0) counts.out += 1

    if (filters.stock === 'in' && stock === 0) return false
    if (filters.stock === 'low' && !low) return false
    if (filters.stock === 'out' && stock > 0) return false
    if (filters.category && filters.category !== cake.category) return false
    if (query && query === normalizeSearchText(targetId)) return String(cake.id) === targetId
    return !query || normalizeSearchText([cake.name, cake.category, cake.id, `#${cake.id}`].join(' ')).includes(query)
  })

  if (filters.sort === 'name') matching.sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  if (filters.sort === 'price-asc') matching.sort((a, b) => a.price - b.price)
  if (filters.sort === 'price-desc') matching.sort((a, b) => b.price - a.price)
  if (filters.sort === 'stock') matching.sort((a, b) => getStock(a) - getStock(b))
  if (filters.sort === 'sold') matching.sort((a, b) => (salesCounts[b.id] ?? -1) - (salesCounts[a.id] ?? -1))

  const pageCount = Math.max(1, Math.ceil(matching.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const start = (currentPage - 1) * pageSize
  const displayed = matching.slice(start, start + pageSize)
  const filtered = Object.keys(defaultFilters).some(key => filters[key] !== defaultFilters[key])

  function changeFilter(key, value) {
    setFilters(current => ({ ...current, [key]: value }))
    setPage(1)
  }

  function resetFilters() {
    setFilters(defaultFilters)
    setPage(1)
  }

  function goToPage(nextPage) {
    setPage(nextPage)
    heading.current?.closest('.admin-store-viewport')?.scrollTo({ top: 0 })
  }

  return (
    <div className="admin-store-content admin-catalog-workspace">
      <div className="admin-store-toolbar">
        <h3 id="admin-store-section-title" ref={heading}>Danh mục bánh</h3>
        <button type="button" className="button button-outline" disabled={loading} onClick={refreshCatalog}>
          {loading ? 'Đang tải…' : 'Làm mới danh mục'}
        </button>
      </div>

      <div className="admin-list-controls">
        <div className="admin-list-chips" role="group" aria-label="Lọc theo tồn kho">
          {stockOptions.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filters.stock === value}
              title={value === 'low' ? 'Còn từ 1 đến 3 chiếc' : undefined}
              onClick={() => changeFilter('stock', value)}
            >
              {label} <span>{counts[value]}</span>
            </button>
          ))}
        </div>

        <div className="admin-list-filter-row">
          <label className="admin-list-search-field">
            Tìm bánh
            <input type="search" value={filters.query} placeholder="Tên, mã bánh hoặc danh mục" onChange={event => changeFilter('query', event.target.value)} />
          </label>
          <label>
            Danh mục
            <select value={filters.category} onChange={event => changeFilter('category', event.target.value)}>
              <option value="">Tất cả danh mục</option>
              {filters.category && !categories.includes(filters.category) && <option value={filters.category}>{filters.category}</option>}
              {categories.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label>
            Sắp xếp
            <select value={filters.sort} onChange={event => changeFilter('sort', event.target.value)}>
              <option value="default">Mặc định</option>
              <option value="name">Tên bánh A–Z</option>
              <option value="price-asc">Giá thấp đến cao</option>
              <option value="price-desc">Giá cao đến thấp</option>
              <option value="stock">Tồn kho ít trước</option>
              <option value="sold">Bán chạy nhất</option>
            </select>
          </label>
        </div>
      </div>

      <div className="admin-store-toolbar admin-list-results">
        <p className="admin-store-count" role="status">
          {loading ? 'Đang tải danh mục…' : displayed.length ? `${start + 1}–${start + displayed.length} / ${matching.length} loại bánh` : '0 loại bánh'}
        </p>
        {filtered && <button type="button" className="button button-outline" onClick={resetFilters}>Xóa bộ lọc</button>}
      </div>

      {error && <p className="admin-store-empty" role="alert">{error}</p>}
      {displayed.length > 0 ? (
        <ul className="admin-catalog-products" aria-busy={loading}>
          {displayed.map(cake => <CakeRow key={cake.id} cake={cake} sold={salesCounts[cake.id]}
            formatPrice={formatPrice} targeted={filters.query === targetId && String(cake.id) === targetId} />)}
        </ul>
      ) : (
        !loading && !error && <p className="admin-store-empty">{cakes.length ? 'Không tìm thấy bánh phù hợp.' : 'Danh mục chưa có bánh nào.'}</p>
      )}

      {pageCount > 1 && (
        <nav className="admin-list-pagination" aria-label="Phân trang danh mục bánh">
          <button type="button" className="button button-outline" disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)}>Trang trước</button>
          <span>Trang {currentPage} / {pageCount}</span>
          <button type="button" className="button button-outline" disabled={currentPage === pageCount} onClick={() => goToPage(currentPage + 1)}>Trang sau</button>
        </nav>
      )}
    </div>
  )
}
