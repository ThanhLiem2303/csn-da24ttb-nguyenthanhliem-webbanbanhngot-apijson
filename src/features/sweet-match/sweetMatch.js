import { getCakeLimit, getCartQuantity } from '../../inventory.js'
import { isRetiredCake } from '../../retiredCakes.js'

export const occasions = [
  ['birthday', 'Sinh nhật'], ['gift', 'Tặng quà'], ['gathering', 'Gặp gỡ bạn bè'], ['everyday', 'Tự thưởng'], ['any', 'Không có dịp đặc biệt'],
]
export const flavors = [
  ['any', 'Hương vị nào cũng được'], ['chocolate', 'Chocolate'], ['fruity', 'Trái cây'],
  ['matcha', 'Matcha'], ['cream', 'Bơ và kem'], ['coffee', 'Cà phê và caramel'],
]
export const palates = [['any', 'Không có ưu tiên'], ['fresh', 'Vị tươi mát'], ['rich', 'Vị đậm đà'], ['crisp', 'Giòn, thơm']]

const flavorTerms = {
  chocolate: /chocolate|socola|cacao|oreo/,
  fruity: /trai cay|dau tay|nho xanh|xoai|dao|cherry|chanh|\bcam\b/,
  matcha: /matcha|tra xanh/,
  cream: /vanilla|kem tuoi|kem sua|kem bo|\bbo\b/,
  coffee: /ca phe|coffee|caramel/,
}
const palateTerms = {
  fresh: flavorTerms.fruity,
  rich: /chocolate|socola|cacao|oreo|ca phe|caramel|kem sua/,
  crisp: /banh quy|croissant|canele|gion/,
}
const occasionTerms = {
  birthday: /banh kem|banh mousse/,
  gift: /banh quy|canele|banh kem/,
  gathering: /banh quy|banh su|donut|croissant/,
  everyday: /pudding|banh quy|banh su|banh ngot/,
}

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}

export function sweetMatch(cakes, cart, { occasion, flavor, palate, budget, people }) {
  if (!Number.isSafeInteger(budget) || budget <= 0 || !Number.isInteger(people) || people < 1 || people > 20) return []
  const preferences = Array.isArray(flavor) ? flavor : [flavor]
  return cakes.flatMap(cake => {
    const price = Number(cake.price)
    const servings = Number.isInteger(cake.servings) && cake.servings > 0 ? cake.servings : null
    const quantity = Math.ceil(people / (servings ?? 1))
    const total = price * quantity
    const available = getCakeLimit(cake) - getCartQuantity(cart, cake.id)
    if (isRetiredCake(cake.id) || !Number.isSafeInteger(total) || price <= 0 || total > budget ||
      available < quantity) return []

    const identity = normalize([cake.name, cake.category].join(' '))
    const ingredients = normalize([identity, ...(Array.isArray(cake.ingredients) ? cake.ingredients : []), cake.description].join(' '))
    const matchedFlavors = preferences.includes('any') ? [] : [...new Set(preferences)]
      .filter(key => Object.hasOwn(flavorTerms, key) && flavorTerms[key].test(ingredients))
    const palateMatch = Boolean(palateTerms[palate]?.test(ingredients))
    const occasionMatch = Boolean(occasionTerms[occasion]?.test(identity))
    return [{ cake, total, quantity, available, servings, matchedFlavors, palateMatch, occasionMatch,
      priority: matchedFlavors.length * 6 + Number(palateMatch) * 3 + Number(occasionMatch) * 2 }]
  }).sort((a, b) => b.priority - a.priority || a.total - b.total ||
    a.cake.name.localeCompare(b.cake.name, 'vi') || String(a.cake.id).localeCompare(String(b.cake.id))).slice(0, 4)
}
