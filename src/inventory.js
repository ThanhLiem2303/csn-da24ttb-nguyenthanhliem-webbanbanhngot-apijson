export function getStock(cake) {
  return Math.max(0, Number(cake.stock) || 0)
}

export function isLowStock(cake) {
  const stock = getStock(cake)
  return stock > 0 && stock <= 3
}

export function getCakeLimit(cake) {
  const stock = Number(cake.stock)
  return Number.isInteger(stock) ? Math.min(20, Math.max(0, stock)) : 0
}

export function getCartQuantity(cart, id) {
  return cart.reduce((total, item) => String(item.id) === String(id) ? total + item.quantity : total, 0)
}
