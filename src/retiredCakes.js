const ids = new Set(['13', '14', '15', '16', '17', '18', '21'])

export function isRetiredCake(id) {
  return ids.has(String(id))
}
