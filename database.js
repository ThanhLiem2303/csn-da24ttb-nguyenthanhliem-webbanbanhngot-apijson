import pg from 'pg'
import { readFileSync } from 'node:fs'

const { Pool } = pg

if (!process.env.DATABASE_URL) {
  throw new Error('Chưa cấu hình DATABASE_URL')
}

const certificate = readFileSync(
  new URL('./prod-ca-2021.crt', import.meta.url),
  'utf8'
)

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    ca: certificate,
    rejectUnauthorized: true
  },
  max: 5,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000
})

export async function prepareNotifications() {
  await pool.query(`
    SELECT pg_advisory_xact_lock(604721);
    CREATE TABLE IF NOT EXISTS public.notification_receipts (
      user_id text NOT NULL,
      event_id text NOT NULL,
      read_at timestamptz,
      deleted_at timestamptz,
      PRIMARY KEY (user_id, event_id)
    );
    ALTER TABLE public.notification_receipts ENABLE ROW LEVEL SECURITY;
    CREATE TABLE IF NOT EXISTS public.admin_notification_receipts
      (LIKE public.notification_receipts INCLUDING ALL);
    ALTER TABLE public.admin_notification_receipts ENABLE ROW LEVEL SECURITY;
    CREATE TABLE IF NOT EXISTS public.admin_stock_observations (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      product_id text NOT NULL,
      name text NOT NULL,
      stock integer NOT NULL,
      state text NOT NULL CHECK (state IN ('in', 'low', 'out')),
      created_at timestamptz NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS admin_stock_observations_product_idx
      ON public.admin_stock_observations (product_id, id DESC);
    ALTER TABLE public.admin_stock_observations ENABLE ROW LEVEL SECURITY
  `)
}

export async function notificationReceipts(userId, admin = false) {
  const table = admin ? 'admin_notification_receipts' : 'notification_receipts'
  const { rows } = await pool.query(`
    SELECT event_id AS id, read_at, deleted_at
    FROM public.${table} WHERE user_id = $1
  `, [userId])
  return new Map(rows.map(row => [row.id, row]))
}

export async function updateNotificationReceipts(userId, ids, deleted, admin = false) {
  if (!ids.length) return
  const table = admin ? 'admin_notification_receipts' : 'notification_receipts'
  await pool.query(`
    INSERT INTO public.${table} AS receipt (user_id, event_id, read_at, deleted_at)
    SELECT DISTINCT $1::text, event.id, NOW(), CASE WHEN $3::boolean THEN NOW() END
    FROM unnest($2::text[]) AS event(id)
    ON CONFLICT (user_id, event_id) DO UPDATE SET
      read_at = COALESCE(receipt.read_at, EXCLUDED.read_at),
      deleted_at = COALESCE(receipt.deleted_at, EXCLUDED.deleted_at)
  `, [userId, ids, deleted])
}

export async function recordAdminStock(products) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('LOCK TABLE public.admin_stock_observations IN SHARE ROW EXCLUSIVE MODE')
    await client.query(`
      INSERT INTO public.admin_stock_observations (product_id, name, stock, state)
      SELECT product.id, product.name, product.stock, product.state
      FROM jsonb_to_recordset($1::jsonb) AS product(id text, name text, stock integer, state text)
      LEFT JOIN LATERAL (
        SELECT state FROM public.admin_stock_observations
        WHERE product_id = product.id ORDER BY id DESC LIMIT 1
      ) AS previous ON TRUE
      WHERE product.state IS DISTINCT FROM previous.state
    `, [JSON.stringify(products)])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function adminStockEvents() {
  const { rows } = await pool.query(`
    SELECT id::text, product_id AS "productId", name, stock, state, created_at AS "createdAt"
    FROM public.admin_stock_observations WHERE state IN ('low', 'out')
  `)
  return rows
}
pool.on('error', (error) => {
  console.error('Lỗi kết nối PostgreSQL:', error.message)
})

export async function testConnection() {
  const result = await pool.query(
    'SELECT current_database() AS database, NOW() AS time'
  )

  console.log('Kết nối PostgreSQL thành công!')
  console.log(result.rows[0])

  return result.rows[0]
}
export async function loadStore() {
  const client = await pool.connect()

  try {
    await client.query(
      'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'
    )

    const users = await client.query(`
      SELECT id, name, email, salt,
        password_hash AS "passwordHash",
        created_at AS "createdAt"
      FROM public.users
    `)

    const orders = await client.query(`
      SELECT id, user_id AS "userId",
        customer, status,
        total, subtotal, discount,
        coupon_code AS "couponCode",
        status_history AS "statusHistory",
        created_at AS "createdAt",
        completed_at AS "completedAt",
        cancelled_at AS "cancelledAt",
        cancellation_reason AS "cancellationReason"
      FROM public.orders
    `)

    const items = await client.query(`
      SELECT order_id AS "orderId",
        cake_id AS "cakeId",
        name, price, quantity,
        image_url AS "imageUrl", note
      FROM public.order_items
      ORDER BY id
    `)

    const reviews = await client.query(`
      SELECT id, cake_id AS "cakeId",
        cake_name AS "cakeName",
        order_id AS "orderId",
        user_id AS "userId",
        author, rating, comment,
        created_at AS "createdAt",
        hidden, reply
      FROM public.reviews
    `)

    const customRequests = await client.query(`
      SELECT id, type, size, flavor,
        color, inscription,
        pickup_date::text AS "pickupDate",
        image, customer,
        created_at AS "createdAt"
      FROM public.custom_requests
    `)

    const normalize = row =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          value instanceof Date
            ? value.toISOString()
            : value
        ])
      )

    const result = {
      users: users.rows.map(normalize),
      orders: orders.rows.map(order => ({
        ...normalize(order),
        total: Number(order.total),
        subtotal: Number(order.subtotal),
        discount: Number(order.discount),
        items: items.rows
          .filter(item => item.orderId === order.id)
          .map(({ orderId, ...item }) => ({
            ...item,
            price: Number(item.price)
          }))
      })),
      reviews: reviews.rows.map(normalize),
      customRequests: customRequests.rows.map(normalize)
    }

    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
export async function saveStore(snapshot, previous) {
  const client = await pool.connect()

  const changed = (before, after) =>
    after.filter(item => {
      const old = before.find(row => row.id === item.id)
      return !old ||
        JSON.stringify(old) !== JSON.stringify(item)
    })

  try {
    await client.query('BEGIN')

    // 1. Lưu tài khoản khách hàng
    for (const user of changed(previous.users, snapshot.users)) {
      await client.query(`
        INSERT INTO public.users
          (id, name, email, salt, password_hash, created_at)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          email = EXCLUDED.email,
          salt = EXCLUDED.salt,
          password_hash = EXCLUDED.password_hash
      `, [
        user.id,
        user.name,
        user.email,
        user.salt,
        user.passwordHash,
        user.createdAt
      ])
    }

    // 2. Lưu đơn hàng
    for (const order of changed(previous.orders, snapshot.orders)) {
      await client.query(`
        INSERT INTO public.orders (
          id, user_id, customer, status,
          total, subtotal, discount, coupon_code,
          status_history, created_at,
          completed_at, cancelled_at,
          cancellation_reason
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13
        )
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          status_history = EXCLUDED.status_history,
          completed_at = EXCLUDED.completed_at,
          cancelled_at = EXCLUDED.cancelled_at,
          cancellation_reason = EXCLUDED.cancellation_reason
      `, [
        order.id,
        order.userId,
        JSON.stringify(order.customer),
        order.status,
        order.total,
        order.subtotal ?? order.total,
        order.discount ?? 0,
        order.couponCode ?? null,
        JSON.stringify(order.statusHistory ?? []),
        order.createdAt,
        order.completedAt ?? null,
        order.cancelledAt ?? null,
        order.cancellationReason ?? null
      ])

      // 3. Lưu chi tiết đơn hàng mới
      const oldOrder = previous.orders.find(
        item => item.id === order.id
      )

      if (!oldOrder) {
        for (const item of order.items) {
          await client.query(`
            INSERT INTO public.order_items (
              order_id, cake_id, name,
              price, quantity, image_url, note
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [
            order.id,
            item.cakeId,
            item.name,
            item.price,
            item.quantity,
            item.imageUrl ?? null,
            item.note ?? null
          ])
        }
      }
    }

    // 4. Lưu đánh giá sản phẩm
    for (const review of changed(previous.reviews, snapshot.reviews)) {
      await client.query(`
        INSERT INTO public.reviews (
          id, cake_id, cake_name, order_id,
          user_id, author, rating, comment,
          created_at, hidden, reply
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11
        )
        ON CONFLICT (id) DO UPDATE SET
          hidden = EXCLUDED.hidden,
          reply = EXCLUDED.reply
      `, [
        review.id,
        review.cakeId,
        review.cakeName,
        review.orderId,
        review.userId,
        review.author,
        review.rating,
        review.comment,
        review.createdAt,
        review.hidden ?? false,
        review.reply
          ? JSON.stringify(review.reply)
          : null
      ])
    }

    // 5. Lưu yêu cầu đặt bánh riêng
    for (const request of changed(
      previous.customRequests,
      snapshot.customRequests
    )) {
      await client.query(`
        INSERT INTO public.custom_requests (
          id, type, size, flavor, color,
          inscription, pickup_date, image,
          customer, created_at
        )
        VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10
        )
        ON CONFLICT (id) DO NOTHING
      `, [
        request.id,
        request.type,
        request.size,
        request.flavor,
        request.color,
        request.inscription,
        request.pickupDate,
        request.image
          ? JSON.stringify(request.image)
          : null,
        JSON.stringify(request.customer),
        request.createdAt
      ])
    }

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
// =========================================
// QUẢN LÝ PHIÊN ĐĂNG NHẬP KHÁCH HÀNG
// =========================================

// Lưu phiên đăng nhập vào PostgreSQL
export async function saveSession(tokenHash, userId, expiresAt) {
  await pool.query(
    `INSERT INTO public.sessions
      (token_hash, user_id, role, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [tokenHash, userId, 'customer', new Date(expiresAt)]
  )
}

// Tìm phiên đăng nhập còn hiệu lực
export async function findSession(tokenHash) {
  const result = await pool.query(
    `SELECT user_id, expires_at
     FROM public.sessions
     WHERE token_hash = $1
       AND role = 'customer'
       AND expires_at > NOW()`,
    [tokenHash]
  )

  const session = result.rows[0]

  if (!session) return null

  return {
    userId: session.user_id,
    expiresAt: new Date(session.expires_at).getTime(),
  }
}

// Xóa phiên khi người dùng đăng xuất
export async function deleteSession(tokenHash) {
  await pool.query(
    `DELETE FROM public.sessions
     WHERE token_hash = $1
       AND role = 'customer'`,
    [tokenHash]
  )
}

// Dọn dẹp các phiên đã hết hạn
export async function cleanupExpiredSessions() {
  await pool.query(
    `DELETE FROM public.sessions
     WHERE expires_at <= NOW()
       AND role = 'customer'`
  )
}
