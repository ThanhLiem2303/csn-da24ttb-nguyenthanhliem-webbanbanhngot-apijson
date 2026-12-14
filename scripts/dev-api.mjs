import { randomBytes } from 'node:crypto'
import { registerHooks } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { PGlite } from '@electric-sql/pglite'

const localEnv = new URL('../.env.api.local', import.meta.url)

async function loadLocalAdminKey() {
  if (process.env.BAKERY_DEV_ADMIN_KEY !== undefined) return process.env.BAKERY_DEV_ADMIN_KEY
  try {
    return parseEnv(await readFile(localEnv, 'utf8')).BAKERY_DEV_ADMIN_KEY
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    const key = randomBytes(32).toString('base64url')
    try {
      await writeFile(localEnv, `BAKERY_DEV_ADMIN_KEY=${key}\n`, { flag: 'wx', mode: 0o600 })
      console.info('Đã tạo .env.api.local cho khóa quản trị riêng trên máy này.')
      return key
    } catch (writeError) {
      if (writeError.code !== 'EEXIST') throw writeError
      return parseEnv(await readFile(localEnv, 'utf8')).BAKERY_DEV_ADMIN_KEY
    }
  }
}

const localAdminKey = await loadLocalAdminKey()
if (!localAdminKey || !/^[\x21-\x7e]{16,128}$/.test(localAdminKey)) {
  throw new Error('BAKERY_DEV_ADMIN_KEY phải có từ 16 đến 128 ký tự ASCII in được, không chứa khoảng trắng.')
}

const dataDir = new URL('../.local-data/', import.meta.url)
await mkdir(dataDir, { recursive: true })
const port = Number(process.env.PORT || 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT không hợp lệ.')
const dbName = port === 3000 ? 'bakery-postgres' : `bakery-postgres-${port}`
const db = new PGlite(fileURLToPath(new URL(`${dbName}/`, dataDir)))
await db.exec(await readFile(new URL('./dev-schema.sql', import.meta.url), 'utf8'))

// PGlite has one connection, so retain exclusive access for each transaction.
let queue = Promise.resolve()
async function acquire() {
  const previous = queue
  let release
  queue = new Promise(resolve => { release = resolve })
  await previous
  return release
}

async function query(sql, values) {
  if (!values?.length && sql.includes(';')) {
    return (await db.exec(sql)).at(-1)
  }
  const result = await db.query(sql, values)
  return { ...result, rowCount: result.affectedRows ?? result.rows.length }
}

class DevPool {
  on() {}

  async connect() {
    return { query, release: await acquire() }
  }

  async query(sql, values) {
    const release = await acquire()
    try {
      return await query(sql, values)
    } finally {
      release()
    }
  }
}

const adapterUrl = new URL('./dev-api.mjs', import.meta.url)
adapterUrl.search = 'pool'
const adapter = Symbol.for('bakery.dev.pool')
globalThis[adapter] = DevPool
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'pg' && context.parentURL === new URL('../database.js', import.meta.url).href) {
      return { url: adapterUrl.href, shortCircuit: true }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url !== adapterUrl.href) return next(url, context)
    return { format: 'module', shortCircuit: true, source: "export default { Pool: globalThis[Symbol.for('bakery.dev.pool')] }" }
  },
})

// Always use the isolated adapter, even if a production URL was inherited.
process.env.DATABASE_URL = 'postgres://dev.invalid/bakery'
process.env.BAKERY_HOST = '127.0.0.1'
process.env.PORT = String(port)
process.env.BAKERY_ADMIN_KEY = localAdminKey
console.info(process.env.BAKERY_DEV_ADMIN_KEY === undefined
  ? 'Đang dùng khóa quản trị từ .env.api.local.'
  : 'Đang dùng khóa quản trị từ biến môi trường BAKERY_DEV_ADMIN_KEY.')
await import('../server.js')
