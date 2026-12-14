import {
  pool,
  testConnection,
  loadStore,
  loadCustomRequests,
  saveStore,
  saveSession,
  findSession,
  deleteSession,
  cleanupExpiredSessions,
  prepareNotifications,
  notificationReceipts,
  updateNotificationReceipts,
  recordAdminStock,
  adminStockEvents,
  createNotificationCampaign,
  findNotificationCustomers,
  sentNotificationCampaigns,
  updateNotificationCampaign,
  customerNotificationCampaigns,
  countNotificationRecipients,
  notificationCampaignStats,
} from './database.js'
import { adminNotificationEvents, customRequestNotifications, notificationEvents } from './notifications.js'
import { prepareCustomRequestWorkflows, updateCustomRequestWorkflow, withCustomRequestWorkflows } from './customRequestWorkflow.js'
import { getStock, isLowStock } from './src/inventory.js'
import { isRetiredCake } from './src/retiredCakes.js'
import { campaignTypes, campaignAudiences, campaignLimits } from './src/notificationCampaign.js'
import { createServer } from 'node:http'
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
} from 'node:crypto'
import { promisify } from 'node:util'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cancellationReasons, getOrderHistory, nextOrderStatus, orderProgress } from './src/orderFlow.js'
import { customCakeOptions, quoteOffers, referenceImageLimit, vietnamToday } from './src/shopOffers.js'

import { reviewTextLimit, summarizeReviews } from './src/reviewData.js'

const scrypt = promisify(scryptCallback)
const ROOT = dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 3000)
const HOST = process.env.BAKERY_HOST || '0.0.0.0'
const STORE_PATH = resolve(
  process.env.BAKERY_DATA_FILE || join(ROOT, 'server-data.json')
)
const PASSWORD_LENGTH = 64
const SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000
const adminSessions = new Map()
const adminProfile = {
  name: process.env.BAKERY_ADMIN_NAME?.trim() || 'Quản trị viên',
}
const adminKey =
  process.env.BAKERY_ADMIN_KEY || randomBytes(24).toString('base64url')

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

let store = { users: [], orders: [], customRequests: [], reviews: [] }
let saveQueue = Promise.resolve()
let cakes = []

function send(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(body))
}

async function readJson(request, maxBytes = 256 * 1024) {
  let bytes = 0
  const chunks = []
  for await (const chunk of request) {
    chunks.push(chunk)
    bytes += chunk.length
    if (bytes > maxBytes) {
      throw new ApiError(413, 'Dữ liệu gửi lên quá lớn.')
    }
  }

  try {
    return JSON.parse(Buffer.concat(chunks, bytes).toString('utf8') || '{}')
  } catch {
    throw new ApiError(400, 'Dữ liệu JSON không hợp lệ.')
  }
}

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email }
}

async function persistStore(snapshot) {
  await saveStore(snapshot, store)
}

function updateStore(change) {
  const update = saveQueue.then(async () => {
    const nextStore = change(store)
    if (nextStore === store) return
    await persistStore(nextStore)
    store = nextStore
  })
  saveQueue = update.catch(() => {})
  return update
}

function bearerToken(request) {
  const authorization = request.headers.authorization || ''
  return authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : ''
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}
async function authenticatedUser(request) {
  const token = bearerToken(request)

  if (!token) {
    throw new ApiError(401, 'Vui lòng đăng nhập để tiếp tục.')
  }

  const tokenHash = hashToken(token)
  const session = await findSession(tokenHash)

  if (!session || session.expiresAt <= Date.now()) {
    throw new ApiError(401, 'Vui lòng đăng nhập để tiếp tục.')
  }

  const user = store.users.find(
    (item) => item.id === session.userId
  )

  if (!user) {
    await deleteSession(tokenHash)
    throw new ApiError(401, 'Phiên đăng nhập không còn hợp lệ.')
  }

  return user
}

async function createSession(user) {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashToken(token)
  const expiresAt = Date.now() + SESSION_LIFETIME_MS

  await saveSession(tokenHash, user.id, expiresAt)

  return { token, user: safeUser(user) }
}

function requireAdminKey(request) {
  const provided = Buffer.from(request.headers['x-admin-key'] || '')
  const expected = Buffer.from(adminKey)
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    throw new ApiError(403, 'Khóa quản trị không chính xác.')
  }
}

function requireAdminSession(request) {
  const token = bearerToken(request)
  const expiresAt = adminSessions.get(token)
  if (!expiresAt || expiresAt <= Date.now()) {
    adminSessions.delete(token)
    throw new ApiError(401, 'Vui lòng đăng nhập lại tài khoản quản trị.')
  }
}

function requireAdmin(request) {
  if (bearerToken(request)) {
    requireAdminSession(request)
  } else {
    requireAdminKey(request)
  }
}

async function registerAccount(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (name.length < 2 || name.length > 60) {
    throw new ApiError(400, 'Họ tên cần có từ 2 đến 60 ký tự.')
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'Email không hợp lệ.')
  }
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'Mật khẩu cần có từ 8 đến 128 ký tự.')
  }
  if (store.users.some((user) => user.email === email)) {
    throw new ApiError(409, 'Email này đã được đăng ký.')
  }

  const salt = randomBytes(16)
  const passwordHash = await scrypt(password, salt, PASSWORD_LENGTH)
  const user = {
    id: randomBytes(16).toString('hex'),
    name,
    email,
    salt: salt.toString('hex'),
    passwordHash: passwordHash.toString('hex'),
    createdAt: new Date().toISOString(),
  }
  await updateStore(current => {
    if (current.users.some(account => account.email === email)) {
      throw new ApiError(409, 'Email này đã được đăng ký.')
    }
    return { ...current, users: [...current.users, user] }
  })
  return await createSession(user)
}

async function loginAccount(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const user = store.users.find((item) => item.email === email)
  if (!user || !password) {
    throw new ApiError(401, 'Email hoặc mật khẩu không chính xác.')
  }

  const passwordHash = await scrypt(
    password,
    Buffer.from(user.salt, 'hex'),
    PASSWORD_LENGTH
  )
  const savedHash = Buffer.from(user.passwordHash, 'hex')
  if (
    passwordHash.length !== savedHash.length ||
    !timingSafeEqual(passwordHash, savedHash)
  ) {
    throw new ApiError(401, 'Email hoặc mật khẩu không chính xác.')
  }
 return await createSession(user)
}

function orderResponse(order) {
  return {
    id: order.id,
    status: order.status,
    items: order.items,
    total: order.total,
    subtotal: order.subtotal ?? (order.discount ? undefined : order.total),
    discount: order.discount ?? 0,
    ...(order.couponCode ? { couponCode: order.couponCode } : {}),
    createdAt: order.createdAt,
    completedAt: order.completedAt || null,
    ...(order.cancelledAt ? { cancelledAt: order.cancelledAt } : {}),
    ...(order.cancellationReason ? { cancellationReason: order.cancellationReason } : {}),
    statusHistory: getOrderHistory(order),
    customer: order.customer,
  }
}

async function listNotifications(events, recipient, admin, observedAt) {
  const receipts = await notificationReceipts(recipient, admin)
  const items = events.filter(event => !receipts.get(event.id)?.deleted_at)
    .map(event => ({ ...event, read: Boolean(receipts.get(event.id)?.read_at) }))
  return { items, unreadCount: items.filter(item => !item.read).length, observedAt }
}

const campaignIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

function validCampaignAudience(audience, customerId) {
  return typeof audience === 'string' && Object.hasOwn(campaignAudiences, audience) &&
    (audience !== 'customer' || (typeof customerId === 'string' && /^[\w-]{1,100}$/.test(customerId)))
}

async function sendNotificationCampaign(request) {
  const body = await readJson(request, 8192)
  const { id, kind, audience } = body ?? {}
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const message = typeof body?.message === 'string' ? body.message.trim() : ''
  const customerId = audience === 'customer' ? body.customerId : null
  if (typeof id !== 'string' || !campaignIdPattern.test(id) ||
      typeof kind !== 'string' || !Object.hasOwn(campaignTypes, kind) ||
      !validCampaignAudience(audience, customerId) ||
      !title || title.length > campaignLimits.title || !message || message.length > campaignLimits.message ||
      /\0/.test(title + message)) {
    throw new ApiError(400, 'Vui lòng kiểm tra tiêu đề, nội dung, loại và người nhận thông báo.')
  }
  const result = await createNotificationCampaign({ id, title, message, kind, audience, customerId })
  if (result.conflict) throw new ApiError(409, 'Mã gửi này đã được dùng cho nội dung khác.')
  if (result.empty) throw new ApiError(422, 'Không tìm thấy khách hàng phù hợp để gửi.')
  return result
}

function publicReview({ id, author, rating, comment, createdAt, reply }) {
  return { id, author, rating, comment, createdAt, reply: reply || null }
}

function visibleReviews(cakeId) {
  return store.reviews.filter(review => review.cakeId === cakeId && !review.hidden)
}

function orderWithReviewOptions(order) {
  const reviewed = new Set(store.reviews.filter(review => review.userId === order.userId).map(review => String(review.cakeId)))
  const cakeIds = order.status === 'completed' ? [...new Set(
    (order.items || []).filter(item => Number(item.quantity) > 0).map(item => String(item.cakeId))
  )] : []
  return { ...orderResponse(order), canCancel: order.status === 'pending',
    reviewedCakeIds: cakeIds.filter(id => reviewed.has(id)),
    reviewableCakeIds: cakeIds.filter(id => !reviewed.has(id) && cakes.some(cake => String(cake.id) === id)) }
}

async function createReview(user, orderId, body) {
  const { cakeId, rating, comment } = body || {}
  if (typeof cakeId !== 'string' || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof comment !== 'string' || comment.length > reviewTextLimit) {
    throw new ApiError(400, 'Chọn từ 1 đến 5 sao. Nhận xét tối đa 600 ký tự.')
  }
  const cake = cakes.find(item => String(item.id) === cakeId)
  if (!cake) throw new ApiError(404, 'Không tìm thấy bánh trong danh mục.')
  const text = comment.trim()
  let saved
  await updateStore(current => {
    const order = current.orders.find(entry => entry.id === orderId && entry.userId === user.id)
    if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng.')
    if (order.status !== 'completed' || !order.items?.some(item => String(item.cakeId) === cakeId && Number(item.quantity) > 0)) {
      throw new ApiError(403, 'Bạn có thể đánh giá bánh đã mua sau khi đơn hoàn thành.')
    }

    const previous = current.reviews.find(review => review.userId === user.id && review.cakeId === cakeId)
    if (previous) {
      if (previous.orderId !== orderId || previous.rating !== rating || previous.comment !== text) {
        throw new ApiError(409, 'Bạn đã đánh giá món bánh này.')
      }
      saved = previous
      return current
    }

    const parts = user.name.trim().split(/\s+/)
    const surname = parts.length > 1 ? parts[0] : ''
    const author = surname ? `${surname} ${parts.slice(1).map(part => Array.from(part)[0] + '.').join(' ')}` : 'Khách đã mua bánh'
    saved = {
      id: randomBytes(8).toString('hex'), cakeId, cakeName: cake.name, orderId, userId: user.id,
      author, rating, comment: text, createdAt: new Date().toISOString(), hidden: false,
    }
    return { ...current, reviews: [...current.reviews, saved] }
  })
  return { cakeId, review: publicReview(saved), summary: summarizeReviews(visibleReviews(cakeId)) }
}

function adminReview(review) {
  return {
    ...publicReview(review),
    cakeId: review.cakeId,
    cakeName: review.cakeName,
    customerName: store.users.find(user => user.id === review.userId)?.name || review.author,
    hidden: review.hidden,
  }
}

async function moderateReview(id, action, body) {
  const reply = body?.reply
  if (action === 'visibility' ? typeof body?.hidden !== 'boolean' :
    typeof reply !== 'string' || !reply.trim() || reply.length > reviewTextLimit) {
    throw new ApiError(400, 'Nội dung cập nhật đánh giá không hợp lệ.')
  }
  let updated
  await updateStore(current => {
    const review = current.reviews.find(item => item.id === id)
    if (!review) throw new ApiError(404, 'Không tìm thấy đánh giá.')
    updated = {
      ...review,
      ...(action === 'visibility' ? { hidden: body.hidden } :
        { reply: { text: reply.trim(), at: new Date().toISOString() } }),
    }
    return { ...current, reviews: current.reviews.map(item => item.id === id ? updated : item) }
  })
  return { review: adminReview(updated), summary: summarizeReviews(visibleReviews(updated.cakeId)), cakeId: updated.cakeId }
}

function catalogMetrics() {
  const sales = new Map()
  for (const order of store.orders) {
    if (order.status !== 'completed') {
      continue
    }
    for (const item of order.items) {
      const cakeId = String(item.cakeId)
      sales.set(cakeId, (sales.get(cakeId) || 0) + Number(item.quantity))
    }
  }

  return cakes.map((cake) => ({
    cakeId: String(cake.id),
    salesCount: sales.get(String(cake.id)) || 0,
  }))
}

async function createOrder(user, body) {
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    throw new ApiError(400, 'Đơn hàng cần có từ 1 đến 50 sản phẩm.')
  }

  const mergedItems = new Map()
  const cakeQuantities = new Map()
  for (const item of body.items) {
    const cakeId = String(item?.cakeId || '')
    const quantity = Number(item?.quantity)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new ApiError(400, 'Số lượng mỗi sản phẩm phải từ 1 đến 20.')
    }
    if (item.note != null && typeof item.note !== 'string') {
      throw new ApiError(400, 'Ghi chú đặt bánh phải là văn bản.')
    }
    const note = (item.note || '').trim()
    if (note.length > 200) {
      throw new ApiError(400, 'Ghi chú đặt bánh tối đa 200 ký tự.')
    }
    const key = JSON.stringify([cakeId, note])
    const previous = mergedItems.get(key)
    mergedItems.set(key, { cakeId, note, quantity: (previous?.quantity || 0) + quantity })
    cakeQuantities.set(cakeId, (cakeQuantities.get(cakeId) || 0) + quantity)
  }

  const cakeById = new Map()
  for (const [cakeId, quantity] of cakeQuantities) {
    const cake = cakes.find(item => String(item.id) === cakeId)
    if (!cake) {
      throw new ApiError(400, 'Đơn hàng có sản phẩm không tồn tại.')
    }
    if (quantity > Math.min(20, Number(cake.stock))) {
      throw new ApiError(400, `${cake.name} không đủ số lượng để đặt.`)
    }
    cakeById.set(cakeId, cake)
  }

  const items = [...mergedItems.values()].map(({ cakeId, note, quantity }) => {
    const cake = cakeById.get(cakeId)
    return {
      cakeId,
      name: cake.name,
      price: Number(cake.price),
      quantity,
      ...(cake.imageUrl ? { imageUrl: cake.imageUrl } : {}),
      ...(note ? { note } : {}),
    }
  })
  const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : ''
  const quote = quoteOffers(items, couponCode)
  if (quote.couponError) throw new ApiError(400, quote.couponError)
  const createdAt = new Date().toISOString()
  const order = {
    id: randomBytes(8).toString('hex'),
    userId: user.id,
    customer: safeUser(user),
    status: 'pending',
    items,
    total: quote.total,
    subtotal: quote.subtotal,
    discount: quote.discount,
    ...(couponCode ? { couponCode } : {}),
    createdAt,
    statusHistory: [{ status: 'pending', at: createdAt }],
  }
  await updateStore(current => ({ ...current, orders: [...current.orders, order] }))
  return orderResponse(order)
}

async function updateOrderStatus(id, status, { userId, reason, legacyComplete = false } = {}) {
  let updatedOrder
  await updateStore(current => {
    const order = current.orders.find(item => item.id === id && (!userId || item.userId === userId))
    if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng.')

    if (order.status === status) {
      updatedOrder = order
      return current
    }

    if (userId) {
      if (order.status !== 'pending') throw new ApiError(409, 'Chỉ có thể hủy đơn đang chờ xác nhận.')
    } else {
      const allowed = nextOrderStatus(order.status) || ''
      if (status !== allowed && !(legacyComplete && order.status === 'pending')) {
        throw new ApiError(409, 'Đơn hàng đã thay đổi trạng thái. Vui lòng tải lại.')
      }
    }

    const now = new Date().toISOString()
    updatedOrder = {
      ...order, status,
      statusHistory: [...getOrderHistory(order), { status, at: now }],
      ...(status === 'completed' ? { completedAt: now } : {}),
      ...(status === 'cancelled' ? { cancelledAt: now, cancellationReason: reason } : {}),
    }
    return { ...current, orders: current.orders.map(item => item.id === id ? updatedOrder : item) }
  })
  return orderResponse(updatedOrder)
}

function validReferenceImage(image) {
  if (!image || typeof image.name !== 'string' || image.name.length > 120 ||
      typeof image.data !== 'string' || image.data.length > Math.ceil(referenceImageLimit / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data) || image.data.length % 4 !== 0) return false
  const data = Buffer.from(image.data, 'base64')
  if (data.length === 0 || data.length > referenceImageLimit) return false
  if (image.type === 'image/jpeg') return data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
  if (image.type === 'image/png') return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  return image.type === 'image/webp' && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'
}

async function createCustomCakeRequest(user, body) {
  const { type, size, flavor, color, pickupDate, image } = body || {}
  const inscription = typeof body?.inscription === 'string' ? body.inscription.trim() : ''
  if (!customCakeOptions.types.includes(type) || !customCakeOptions.sizes.includes(size) ||
      !customCakeOptions.flavors.includes(flavor) || !/^#[0-9a-f]{6}$/i.test(color)) {
    throw new ApiError(400, 'Vui lòng chọn loại bánh, kích thước, hương vị và màu sắc hợp lệ.')
  }
  const date = typeof pickupDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(pickupDate) ? new Date(pickupDate) : null
  if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== pickupDate || pickupDate < vietnamToday()) {
    throw new ApiError(400, 'Vui lòng chọn ngày nhận hợp lệ từ hôm nay trở đi.')
  }
  if (inscription.length > 100) throw new ApiError(400, 'Nội dung chữ tối đa 100 ký tự.')
  if (image != null && !validReferenceImage(image)) throw new ApiError(400, 'Ảnh mẫu cần là JPG, PNG hoặc WebP, tối đa 400 KB.')

  const customRequest = {
    id: randomBytes(8).toString('hex'),
    type, size, flavor, color, inscription, pickupDate,
    image: image ? { name: image.name, data: image.data, type: image.type } : null,
    customer: safeUser(user),
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  await updateStore(current => ({ ...current, customRequests: [...current.customRequests, customRequest] }))
  return { id: customRequest.id, pickupDate, status: customRequest.status }
}

async function handle(request, response) {
  const origin = request.headers.origin
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL,
].filter(Boolean)

if (origin && allowedOrigins.includes(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Vary', 'Origin')
  }
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, Content-Type, X-Admin-Key'
  )
  if (request.method === 'OPTIONS') {
    response.writeHead(204)
    response.end()
    return
  }

  const url = new URL(request.url, `http://${HOST}:${PORT}`)
  const method = request.method
  try {
    if (method === 'GET' && url.pathname === '/cakes') {
      send(response, 200, cakes)
      return
    }
    if (method === 'GET' && url.pathname === '/catalog/metrics') {
      send(response, 200, catalogMetrics())
      return
    }
    if (method === 'POST' && url.pathname === '/auth/register') {
      send(response, 201, await registerAccount(await readJson(request)))
      return
    }
    if (method === 'POST' && url.pathname === '/auth/login') {
      send(response, 200, await loginAccount(await readJson(request)))
      return
    }
    if (method === 'GET' && url.pathname === '/auth/me') {
     send(response, 200, { user: safeUser(await authenticatedUser(request)) })
      return
    }
    if (method === 'POST' && url.pathname === '/auth/logout') {
      const token = bearerToken(request)

if (token) {
  await deleteSession(hashToken(token))
}
      send(response, 200, { ok: true })
      return
    }
    if (method === 'GET' && url.pathname === '/shop/features') {
      send(response, 200, { customCakeRequests: true, customRequestWorkflow: true,
        customRequestLegacyConfirmation: true, offers: true, reviews: true })
      return
    }
    if (url.pathname === '/admin/notification-campaigns' && (method === 'GET' || method === 'POST')) {
      requireAdminSession(request)
      if (method === 'POST') {
        const result = await sendNotificationCampaign(request)
        send(response, result.replay ? 200 : 201, result)
      } else {
        const page = Number(url.searchParams.get('page') ?? 1)
        const kind = url.searchParams.get('kind') ?? ''
        const query = (url.searchParams.get('q') ?? '').trim()
        if (!Number.isSafeInteger(page) || page < 1 || page > 10000) throw new ApiError(400, 'Số trang không hợp lệ.')
        if ((kind && !Object.hasOwn(campaignTypes, kind)) || query.length > 100 || /\0/.test(query)) {
          throw new ApiError(400, 'Bộ lọc lịch sử không hợp lệ.')
        }
        send(response, 200, await sentNotificationCampaigns(url.searchParams.get('hidden') === '1', page, kind, query))
      }
      return
    }
    if (method === 'GET' && url.pathname === '/admin/notification-campaigns/stats') {
      requireAdminSession(request)
      send(response, 200, await notificationCampaignStats())
      return
    }
    if (method === 'GET' && url.pathname === '/admin/notification-campaigns/recipient-count') {
      requireAdminSession(request)
      const audience = url.searchParams.get('audience')
      const customerId = audience === 'customer' ? url.searchParams.get('customerId') : null
      if (!validCampaignAudience(audience, customerId)) throw new ApiError(400, 'Đối tượng nhận không hợp lệ.')
      send(response, 200, await countNotificationRecipients(audience, customerId))
      return
    }
    if (method === 'GET' && url.pathname === '/admin/notification-campaigns/customers') {
      requireAdminSession(request)
      const query = (url.searchParams.get('q') ?? '').trim()
      if (query.length > 100 || /\0/.test(query)) throw new ApiError(400, 'Từ khóa tìm kiếm không hợp lệ.')
      send(response, 200, query.length >= 2 ? await findNotificationCustomers(query) : [])
      return
    }
    const campaignMatch = url.pathname.match(/^\/admin\/notification-campaigns\/([\w-]+)\/(hide|revoke)$/)
    if (method === 'POST' && campaignMatch) {
      requireAdminSession(request)
      const [, id, action] = campaignMatch
      if (!campaignIdPattern.test(id) || !(await updateNotificationCampaign(id, action))) {
        throw new ApiError(404, 'Không tìm thấy thông báo đã gửi.')
      }
      send(response, 200, { ok: true })
      return
    }
    const notificationMatch = url.pathname.match(/^(\/admin)?\/notifications(?:\/([\w:-]+))?$/)
    if (notificationMatch) {
      const [, adminPrefix, id] = notificationMatch
      const admin = Boolean(adminPrefix)
      const list = method === 'GET' && !id
      const readAll = method === 'POST' && id === 'read-all'
      const updateOne = id && id !== 'read-all' && (method === 'POST' || method === 'DELETE')
      if (list || readAll || updateOne) {
        let recipient, events
        const observedAt = new Date().toISOString()
        if (admin) {
          requireAdminSession(request)
          recipient = 'store'
          const stock = await adminStockEvents()
          const requests = await withCustomRequestWorkflows(await loadCustomRequests({ includeImage: false }))
          events = adminNotificationEvents({ ...store, customRequests: requests }, stock)
          events.push(...customRequestNotifications(requests, true))
          events.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        } else {
          const user = await authenticatedUser(request)
          recipient = user.id
          const campaigns = await customerNotificationCampaigns(recipient)
          const requests = await withCustomRequestWorkflows(await loadCustomRequests({ customerId: recipient, includeImage: false }))
          events = [...notificationEvents(user, store.orders), ...customRequestNotifications(requests), ...campaigns.map(campaign => {
            const { label: category, type, icon } = campaignTypes[campaign.kind]
            return {
              ...campaign, id: 'campaign:' + campaign.id, category, type, icon, campaign: true,
              createdAt: new Date(campaign.createdAt).toISOString(),
            }
          })].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        }
        if (updateOne && !events.some(item => item.id === id)) {
          throw new ApiError(404, 'Không tìm thấy thông báo.')
        }
        if (!list) {
          const ids = readAll ? events.map(item => item.id) : [id]
          await updateNotificationReceipts(recipient, ids, method === 'DELETE', admin)
        }
        send(response, 200, await listNotifications(events, recipient, admin, observedAt))
        return
      }
    }
    if (method === 'POST' && url.pathname === '/custom-cake-requests') {
      const user = await authenticatedUser(request)
      send(response, 201, await createCustomCakeRequest(user, await readJson(request, 560 * 1024)))
      return
    }
    if (method === 'GET' && url.pathname === '/admin/custom-cake-requests') {
      requireAdmin(request)
      send(response, 200, await withCustomRequestWorkflows(await loadCustomRequests()))
      return
    }
    if (method === 'GET' && url.pathname === '/custom-cake-requests') {
      const user = await authenticatedUser(request)
      send(response, 200, await withCustomRequestWorkflows(await loadCustomRequests({ customerId: user.id })))
      return
    }
    const customWorkflow = url.pathname.match(/^(\/admin)?\/custom-cake-requests\/([\w-]{1,100})\/workflow$/)
    if (method === 'POST' && customWorkflow) {
      const [, admin, id] = customWorkflow
      let customerId
      if (admin) requireAdmin(request)
      else customerId = (await authenticatedUser(request)).id
      const result = await updateCustomRequestWorkflow(id, customerId, await readJson(request, 8192))
      if (result.error) throw new ApiError(result.error, result.message)
      send(response, 200, result)
      return
    }
    if (method === 'GET' && url.pathname === '/orders/capabilities') {
      send(response, 200, { itemNotes: true, customerCancellation: true, orderWorkflow: true })
      return
    }
    if (method === 'POST' && url.pathname === '/orders') {
      const body = await readJson(request)
     const user = await authenticatedUser(request)
      send(
        response,
        201,
        await createOrder(user, body)
      )
      return
    }
    if (method === 'GET' && url.pathname === '/orders/mine') {
   const user = await authenticatedUser(request)
      send(
        response,
        200,
        store.orders
          .filter((order) => order.userId === user.id)
          .map(orderWithReviewOptions)
      )
      return
    }
    const ownOrderMatch = url.pathname.match(/^\/orders\/mine\/([\w-]{1,100})$/)
    if (method === 'GET' && ownOrderMatch) {
      const user = await authenticatedUser(request)
      const id = ownOrderMatch[1]
      const order = store.orders.find(item => item.userId === user.id &&
        (item.id === id || (/^[0-9a-f]{16}$/i.test(id) && item.id === id.toLowerCase())))
      if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng.')
      send(response, 200, orderWithReviewOptions(order))
      return
    }
    if (method === 'GET' && url.pathname === '/reviews/summary') {
      send(response, 200, Object.fromEntries(cakes.map(cake => [
        String(cake.id), summarizeReviews(visibleReviews(String(cake.id))),
      ])))
      return
    }
    const cakeReviewsMatch = url.pathname.match(/^\/cakes\/([^/]+)\/reviews$/)
    if (method === 'GET' && cakeReviewsMatch) {
      const cakeId = cakeReviewsMatch[1]
      if (!cakes.some(cake => String(cake.id) === cakeId)) throw new ApiError(404, 'Không tìm thấy bánh.')
      const reviews = visibleReviews(cakeId)
      send(response, 200, { summary: summarizeReviews(reviews), reviews: [...reviews].reverse().map(publicReview) })
      return
    }
    const reviewOrderMatch = url.pathname.match(/^\/orders\/([^/]+)\/reviews$/)
    if (method === 'POST' && reviewOrderMatch) {
      const user = await authenticatedUser(request)
      send(response, 201, await createReview(user, reviewOrderMatch[1], await readJson(request, 8192)))
      return
    }
    if (method === 'GET' && url.pathname === '/admin/reviews') {
      requireAdmin(request)
      send(response, 200, [...store.reviews].reverse().map(adminReview))
      return
    }
    const moderationMatch = url.pathname.match(/^\/admin\/reviews\/([^/]+)\/(visibility|reply)$/)
    if (method === 'POST' && moderationMatch) {
      requireAdmin(request)
      send(response, 200, await moderateReview(moderationMatch[1], moderationMatch[2], await readJson(request, 8192)))
      return
    }
    const cancelOrderMatch = url.pathname.match(/^\/orders\/([^/]+)\/cancel$/)
    if (method === 'POST' && cancelOrderMatch) {
      const user = await authenticatedUser(request)
      const body = await readJson(request, 2048)
      if (typeof body?.reason !== 'string' || !Object.hasOwn(cancellationReasons, body.reason)) {
        throw new ApiError(400, 'Vui lòng chọn lý do hủy đơn.')
      }
      send(response, 200, await updateOrderStatus(cancelOrderMatch[1], 'cancelled', { userId: user.id, reason: body.reason }))
      return
    }
    if (method === 'POST' && url.pathname === '/admin/auth/login') {
      requireAdminKey(request)
      const token = randomBytes(32).toString('base64url')
      adminSessions.set(token, Date.now() + SESSION_LIFETIME_MS)
      send(response, 200, { token, user: adminProfile })
      return
    }
    if (method === 'GET' && url.pathname === '/admin/auth/me') {
      requireAdminSession(request)
      send(response, 200, { user: adminProfile })
      return
    }
    if (method === 'POST' && url.pathname === '/admin/auth/logout') {
      adminSessions.delete(bearerToken(request))
      send(response, 200, { ok: true })
      return
    }
    if (method === 'GET' && url.pathname === '/admin/orders') {
      requireAdmin(request)
      send(response, 200, store.orders.map(orderResponse))
      return
    }

    const statusOrderMatch = url.pathname.match(/^\/admin\/orders\/([^/]+)\/(status|complete)$/)
    if (method === 'POST' && statusOrderMatch) {
      requireAdmin(request)
      const [, id, action] = statusOrderMatch
      if (action === 'complete') {
        send(response, 200, await updateOrderStatus(id, 'completed', { legacyComplete: true }))
      } else {
        const body = await readJson(request, 2048)
        if (typeof body?.status !== 'string' || !orderProgress.slice(1).includes(body.status)) {
          throw new ApiError(400, 'Trạng thái đơn hàng không hợp lệ.')
        }
        send(response, 200, await updateOrderStatus(id, body.status))
      }
      return
    }

    send(response, 404, { error: 'Không tìm thấy API.' })
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500
    if (status === 500) {
      console.error('Lỗi API:', error)
    }
    send(response, status, {
      error: status === 500 ? 'Máy chủ gặp lỗi khi xử lý yêu cầu.' : error.message,
    })
  }
}

async function start() {
  const database = JSON.parse(await readFile(join(ROOT, 'db.json'), 'utf8'))
  if (!Array.isArray(database.cakes)) {
    throw new Error('db.json cần có danh sách cakes.')
  }
  cakes = database.cakes

 await testConnection()
 await prepareNotifications()
 await prepareCustomRequestWorkflows()
 await recordAdminStock(cakes.filter(cake => !isRetiredCake(cake.id)).map(cake => {
   const stock = getStock(cake)
   return {
     id: String(cake.id), name: cake.name, stock: Math.trunc(stock),
     state: stock === 0 ? 'out' : isLowStock(cake) ? 'low' : 'in',
   }
 }))
 await cleanupExpiredSessions()
store = await loadStore()
console.info('Đã tải dữ liệu từ PostgreSQL.')

  const server = createServer(handle)
  server.listen(PORT, HOST, () => {
    console.info(`API Góc Ngọt đang chạy tại http://${HOST}:${PORT}`)
    console.info(
      process.env.BAKERY_ADMIN_KEY
        ? 'Đã dùng khóa quản trị trong BAKERY_ADMIN_KEY.'
        : `Khóa quản trị demo (được tạo lại mỗi lần khởi động): ${adminKey}`
    )
  })
}

start().catch((error) => {
  console.error('Không khởi động được API Góc Ngọt:', error)
  process.exitCode = 1
})
