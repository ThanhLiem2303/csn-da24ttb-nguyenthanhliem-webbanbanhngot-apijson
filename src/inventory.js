export function getStock(cake) {
  return Math.max(0, Number(cake.stock) || 0)
}

export function isLowStock(cake) {
  const stock = getStock(cake)
  return stock > 0 && stock <= 3
}
