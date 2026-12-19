import { useEffect, useRef, useState } from 'react'
import { ShopDialog } from '../../components/shop-actions/ShopActions.jsx'
import { getCakeLimit, getCartQuantity } from '../../inventory.js'

function initialSelection(items, products, cart) {
  const used = new Map()
  return items.map(item => {
    const id = String(item.cakeId)
    const cake = products.get(id)
    const available = cake ? Math.max(0, getCakeLimit(cake) - getCartQuantity(cart, id) - (used.get(id) || 0)) : 0
    const quantity = Math.min(available, Math.max(0, Math.trunc(Number(item.quantity) || 0)))
    used.set(id, (used.get(id) || 0) + quantity)
    return { selected: quantity > 0, quantity: quantity || 1 }
  })
}

export default function OrderReorder({ order, cart, loadCatalog, formatPrice, onAdd, onClose }) {
  const items = order.items || []
  const [catalog, setCatalog] = useState(null)
  const [choices, setChoices] = useState([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [retry, setRetry] = useState(0)
  const request = useRef(null)
  const startingCart = useRef(cart)

  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    loadCatalog(controller.signal).then(cakes => {
      if (controller.signal.aborted) return
      const products = new Map(cakes.map(cake => [String(cake.id), cake]))
      setCatalog(products)
      setChoices(initialSelection(order.items || [], products, startingCart.current))
    }).catch(() => {
      if (!controller.signal.aborted) setError('Không tải được giá và tồn kho hiện tại. Vui lòng thử lại.')
    }).finally(() => { if (request.current === controller) request.current = null })
    return () => { controller.abort(); request.current?.abort() }
  }, [loadCatalog, order, retry])

  function availableFor(index) {
    const id = String(items[index].cakeId)
    const cake = catalog.get(id)
    const other = choices.reduce((sum, choice, line) =>
      line !== index && choice.selected && String(items[line].cakeId) === id ? sum + (Number(choice.quantity) || 0) : sum, 0)
    return cake ? Math.max(0, getCakeLimit(cake) - getCartQuantity(cart, id) - other) : 0
  }

  function change(index, patch) {
    setError('')
    setChoices(current => current.map((choice, line) => line === index ? { ...choice, ...patch } : choice))
  }

  const selected = choices.flatMap((choice, index) => choice.selected ? [{ ...choice, index }] : [])
  const valid = selected.length > 0 && selected.every(({ index, quantity }) =>
    Number.isInteger(quantity) && quantity > 0 && quantity <= availableFor(index))
  const total = selected.reduce((sum, { index, quantity }) =>
    sum + Number(catalog.get(String(items[index].cakeId))?.price || 0) * quantity, 0)

  async function add(event) {
    event.preventDefault()
    if (!valid || request.current) return
    setError('')
    setSubmitting(true)
    const controller = new AbortController()
    request.current = controller
    try {
      const cakes = await loadCatalog(controller.signal)
      if (controller.signal.aborted) return
      const latest = new Map(cakes.map(cake => [String(cake.id), cake]))
      const used = new Map()
      const products = []
      for (const { index, quantity } of selected) {
        const item = items[index]
        const id = String(item.cakeId)
        const cake = latest.get(id)
        const count = (used.get(id) || 0) + quantity
        if (!cake || Number(cake.price) !== Number(catalog.get(id)?.price) ||
            count + getCartQuantity(cart, id) > getCakeLimit(cake)) {
          setCatalog(latest)
          setChoices(current => current.map((choice, line) => {
            const productId = String(items[line].cakeId)
            const fresh = latest.get(productId)
            return fresh && getCakeLimit(fresh) > getCartQuantity(cart, productId) ? choice : { ...choice, selected: false }
          }))
          setError('Giá hoặc tồn kho vừa thay đổi. Kiểm tra lại lựa chọn trước khi thêm vào giỏ.')
          return
        }
        used.set(id, count)
        products.push({ ...cake, quantity, note: typeof item.note === 'string' ? item.note.trim().slice(0, 200) : '' })
      }
      onAdd(products)
    } catch {
      if (!controller.signal.aborted) setError('Chưa kiểm tra được danh mục mới nhất. Giỏ hàng vẫn giữ nguyên.')
    } finally {
      if (request.current === controller) request.current = null
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  return <ShopDialog title="Mua lại hương vị yêu thích" className="order-reorder-dialog" closeDisabled={submitting}
    onClose={() => { if (!submitting) onClose() }}>
    <p>Chọn món từ đơn #{order.id}. Giá và số lượng được kiểm tra theo danh mục hiện tại.</p>
    {!catalog && !error && <p role="status">Đang kiểm tra giá và tồn kho…</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {!catalog && error && <button type="button" className="button button-outline" onClick={() => { setError(''); setRetry(value => value + 1) }}>Thử lại</button>}
    {catalog && <form onSubmit={add} className="order-reorder-form">
      {!items.length && <p>Đơn này không có món để mua lại.</p>}
      {items.map((item, index) => {
        const cake = catalog.get(String(item.cakeId))
        const choice = choices[index]
        const max = availableFor(index)
        const unavailable = !cake || getCakeLimit(cake) <= getCartQuantity(cart, item.cakeId)
        return <div className="order-reorder-line" key={index}>
          <label className="order-reorder-choice">
            <input type="checkbox" checked={choice.selected} disabled={submitting || unavailable || (!choice.selected && max === 0)}
              onChange={event => change(index, { selected: event.target.checked, quantity: Math.min(max, Math.max(1, choice.quantity || 1)) })} />
            {cake?.imageUrl && <img src={cake.imageUrl} alt="" loading="lazy" />}
            <span><strong>{cake?.name || item.name}</strong>
              <small>{!cake ? 'Sản phẩm không còn trong danh mục.' : getCakeLimit(cake) === 0 ? 'Đã hết hàng.' :
                unavailable ? 'Giỏ hàng đã chứa toàn bộ số lượng có thể đặt.' : `Có thể thêm tối đa ${max} chiếc cho lựa chọn này.`}</small>
              {cake && <small>{item.price != null && Number(item.price) !== Number(cake.price)
                ? `Giá đã đổi từ ${formatPrice(item.price)} sang ${formatPrice(cake.price)}/chiếc` : `${formatPrice(cake.price)}/chiếc`}</small>}
              {item.note && <small>Ghi chú món · {item.note}</small>}
            </span>
          </label>
          {!unavailable && <label className="order-reorder-quantity">Số lượng
            <input type="number" min="1" max={max} step="1" value={choice.quantity}
              disabled={submitting || !choice.selected} required
              onChange={event => change(index, { quantity: event.target.value === '' ? '' : Number(event.target.value) })} />
          </label>}
        </div>
      })}
      <div className="customer-order-card-total"><span>Tạm tính theo giá hiện tại</span><strong>{formatPrice(total)}</strong></div>
      <button type="submit" className="button button-primary" disabled={!valid || submitting}>{submitting ? 'Đang kiểm tra lại…' : 'Thêm vào giỏ hàng'}</button>
    </form>}
  </ShopDialog>
}
