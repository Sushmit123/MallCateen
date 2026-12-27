/** Turns any API failure into one readable sentence */
export function errorText(error) {
  const detail = error?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length) {
    const { loc = [], msg = '' } = detail[0]
    if (msg.startsWith('Value error, ')) return msg.slice(13)
    const field = loc.filter((part) => part !== 'body' && typeof part === 'string').pop()
    return field ? `${field.replaceAll('_', ' ')}: ${msg}` : msg
  }
  if (error?.status === 'FETCH_ERROR') return 'Cannot reach the canteen server. Is it running?'
  return 'Something went wrong. Please try again'
}
