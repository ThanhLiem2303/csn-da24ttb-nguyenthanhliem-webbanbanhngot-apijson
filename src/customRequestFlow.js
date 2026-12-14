export const requestStatuses = {
  pending: 'Chờ xử lý', quoted: 'Đã báo giá', confirmed: 'Đã xác nhận',
  preparing: 'Đang thực hiện', ready: 'Sẵn sàng nhận', completed: 'Hoàn thành',
  rejected: 'Đã từ chối', cancelled: 'Đã hủy',
  unknown: 'Chưa xác định',
}

export function normalizeRequestStatus(status) {
  const key = typeof status === 'string' ? status.trim().toLowerCase() : ''
  return Object.hasOwn(requestStatuses, key) ? key : 'unknown'
}

export function normalizeRequestWorkflow(workflow) {
  const history = Array.isArray(workflow?.history) ? workflow.history.filter(
    entry => entry && Number.isFinite(Date.parse(entry.at)),
  ) : []
  const status = normalizeRequestStatus(workflow?.status)
  const latest = history.reduce((last, entry) => !last || Date.parse(entry.at) >= Date.parse(last.at) ? entry : last, null)
  return { ...workflow, history, status: status === 'unknown' ? normalizeRequestStatus(latest?.status) : status }
}

export const adminTransitions = {
  pending: ['quoted', 'rejected', 'cancelled'],
  quoted: ['cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
}

export const quoteLimit = 100_000_000
export const noteLimit = 500

export function legacyStatusChoices(request) {
  if (request.status !== 'unknown') return []
  const choices = ['preparing', 'completed', 'cancelled']
  return !request.quote && !request.response ? ['pending', ...choices] : choices
}
