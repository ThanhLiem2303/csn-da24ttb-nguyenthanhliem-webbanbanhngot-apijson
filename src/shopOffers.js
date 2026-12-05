export const saleRates = Object.freeze({ 20: 10, 25: 10 })

export const sweetCombo = null

export const shopCoupons = Object.freeze([
  { code: 'NGOT10', label: 'Ưu đãi Góc Ngọt', percent: 10 },
  { code: 'GIANGSINH', label: 'Ưu đãi Giáng sinh', percent: 15, from: '2026-12-20', to: '2026-12-26' },
])

export const customCakeOptions = Object.freeze({
  types: ['Bánh kem', 'Bánh mousse', 'Bánh cuộn', 'Cupcake', 'Bánh theo mẫu'],
  sizes: ['Nhỏ', 'Vừa', 'Lớn', 'Trao đổi với tiệm'],
  flavors: ['Vanilla', 'Chocolate', 'Matcha', 'Dâu', 'Xoài', 'Theo mẫu'],
})

export const referenceImageLimit = 400 * 1024

export function vietnamToday(now = Date.now()) {
  return new Date(now + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function isCouponActive(coupon, date = vietnamToday()) {
  return (!coupon.from || date >= coupon.from) && (!coupon.to || date <= coupon.to)
}

export function quoteOffers(items, rawCode = '', date = vietnamToday()) {
  let subtotal = 0
  let saleDiscount = 0
  const products = new Map()
  for (const item of items) {
    const id = String(item.cakeId ?? item.id)
    const price = Number(item.price)
    const lineTotal = price * item.quantity
    subtotal += lineTotal
    saleDiscount += Math.floor(lineTotal * (saleRates[id] || 0) / 100)
    products.set(id, { price, quantity: (products.get(id)?.quantity || 0) + item.quantity })
  }

  const comboProducts = sweetCombo?.cakeIds.map(id => products.get(id))
  const comboDiscount = comboProducts?.length && comboProducts.every(Boolean)
    ? Math.floor(comboProducts.reduce((total, item) => total + item.price, 0) * sweetCombo.percent / 100)
      * Math.min(...comboProducts.map(item => item.quantity))
    : 0
  const code = rawCode.trim().toUpperCase()
  const coupon = shopCoupons.find(entry => entry.code === code)
  const couponError = code && !coupon
    ? 'Mã giảm giá không hợp lệ.'
    : coupon && !isCouponActive(coupon, date) ? 'Mã này chưa có hiệu lực hoặc đã hết hạn.' : ''
  const codeDiscount = coupon && !couponError
    ? Math.floor((subtotal - saleDiscount - comboDiscount) * coupon.percent / 100)
    : 0
  const discount = saleDiscount + comboDiscount + codeDiscount
  return { subtotal, saleDiscount, comboDiscount, codeDiscount, discount, total: subtotal - discount, couponError }
}
