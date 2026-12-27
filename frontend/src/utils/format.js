const rupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export const money = (value) => `₹${rupees.format(value ?? 0)}`

export const firstName = (name = '') => name.split(' ')[0]

/** "TechCorp Pvt Ltd" -> "TechCorp" */
export const shortCompany = (name = '') => name.replace(/\s+(pvt\.?\s*ltd\.?|private limited|ltd\.?|limited)$/i, '')

export const phone = (value = '') => value.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2')

export const time = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

export const date = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

export const dateTime = (iso) => `${date(iso)}, ${time(iso)}`

export const minutesSince = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso)) / 60000))

export function timeAgo(iso) {
  const minutes = minutesSince(iso)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`
  return `${Math.floor(minutes / 1440)}d ago`
}

/** "21:30:00" -> "9:30 PM" */
export function clockTime(value) {
  const [hours, minutes] = value.split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`
}

export const hourLabel = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`

/** Local calendar date as YYYY-MM-DD, `daysAgo` days back */
export function isoDay(daysAgo = 0) {
  const day = new Date()
  day.setDate(day.getDate() - daysAgo)
  return toIso(day)
}

export const isoMonthStart = () => `${isoDay().slice(0, 8)}01`

const toIso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
