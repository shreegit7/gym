export function formatNpr(value) {
  return `Rs ${new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value ?? 0)}`
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

export function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function formatDaysRemaining(days) {
  if (days == null) return 'No membership'
  if (days < 0) return 'Expired'
  return `${days} day${days === 1 ? '' : 's'} remaining`
}
