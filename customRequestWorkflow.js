import { pool } from './database.js'
import { adminTransitions, legacyStatusChoices, normalizeRequestWorkflow, quoteLimit, noteLimit } from './src/customRequestFlow.js'

export async function prepareCustomRequestWorkflows() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.custom_request_workflows (
      request_id text PRIMARY KEY,
      workflow jsonb NOT NULL
    );
    ALTER TABLE public.custom_request_workflows ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.custom_request_workflows FROM PUBLIC;
  `)
}

export async function withCustomRequestWorkflows(requests) {
  if (!requests.length) return []
  const { rows } = await pool.query(
    'SELECT request_id, workflow FROM public.custom_request_workflows WHERE request_id = ANY($1::text[])',
    [requests.map(request => String(request.id))],
  )
  const workflows = new Map(rows.map(row => [row.request_id, row.workflow]))
  return requests.map(request => ({
    ...request, ...normalizeRequestWorkflow(workflows.get(String(request.id))),
  }))
}

export function nextCustomRequestWorkflow(current, input, actor, at) {
  const status = input?.status
  const allowed = actor === 'admin'
    ? adminTransitions[current.status]
    : current.status === 'quoted' ? ['confirmed', 'rejected'] : []
  if (!allowed?.includes(status)) return { error: 409, message: 'Trạng thái đã thay đổi hoặc thao tác này chưa được phép.' }

  const note = typeof input.note === 'string' ? input.note.trim() : ''
  const reasonRequired = status === 'cancelled' || (status === 'rejected' && actor === 'admin')
  if (note.length > noteLimit) return { error: 400, message: `Ghi chú tối đa ${noteLimit} ký tự.` }
  if (reasonRequired && !note) return { error: 400, message: 'Vui lòng nhập lý do khi hủy hoặc từ chối yêu cầu.' }
  if (status === 'quoted' && (!Number.isSafeInteger(input.amount) || input.amount <= 0 || input.amount > quoteLimit)) {
    return { error: 400, message: 'Giá báo phải là số nguyên từ 1 đến 100.000.000 đ.' }
  }
  if (status === 'completed' && input.handedOver !== true) {
    return { error: 400, message: 'Vui lòng xác nhận đã bàn giao bánh.' }
  }
  return {
    ...current,
    status,
    updatedAt: at,
    ...(status === 'quoted' ? { quote: { amount: input.amount, note, sentAt: at } } : {}),
    ...(actor === 'customer' ? { response: { status, note, at } } : {}),
    history: [...current.history, { status, at, actor, note: status === 'quoted' ? '' : note }],
  }
}

export function confirmLegacyRequestStatus(current, input, at) {
  if (current.status !== 'unknown') return { error: 409, message: 'Yêu cầu đã có trạng thái. Hãy làm mới dữ liệu.' }
  const status = input.status
  const note = typeof input.note === 'string' ? input.note.trim() : ''
  if (!legacyStatusChoices(current).includes(status) || input.confirmed !== true) {
    return { error: 400, message: 'Hãy chọn và xác nhận trạng thái phù hợp.' }
  }
  if (note.length > noteLimit || (status !== 'pending' && !note)) {
    return { error: 400, message: `Hãy ghi căn cứ xác nhận (tối đa ${noteLimit} ký tự).` }
  }
  return { ...current, status, updatedAt: at, statusConfirmation: { status, at, note } }
}

export async function updateCustomRequestWorkflow(id, customerId, input) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows: [parent] } = await client.query(
      'SELECT customer FROM public.custom_requests WHERE id = $1 FOR UPDATE', [id],
    )
    if (!parent || (customerId != null && parent.customer?.id !== customerId)) {
      await client.query('ROLLBACK')
      return { error: 404, message: 'Không tìm thấy yêu cầu đặt bánh.' }
    }
    const { rows: [row] } = await client.query(
      'SELECT workflow FROM public.custom_request_workflows WHERE request_id = $1', [id],
    )
    const current = normalizeRequestWorkflow(row?.workflow)
    const at = new Date().toISOString()
    const workflow = input?.action === 'confirm-legacy'
      ? customerId == null ? confirmLegacyRequestStatus(current, input, at)
        : { error: 403, message: 'Chỉ quản trị viên được xác nhận trạng thái cũ.' }
      : nextCustomRequestWorkflow(current, input, customerId == null ? 'admin' : 'customer', at)
    if (workflow.error) {
      await client.query('ROLLBACK')
      return workflow
    }
    await client.query(`
      INSERT INTO public.custom_request_workflows (request_id, workflow) VALUES ($1, $2)
      ON CONFLICT (request_id) DO UPDATE SET workflow = EXCLUDED.workflow
    `, [id, workflow])
    await client.query('COMMIT')
    return workflow
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
