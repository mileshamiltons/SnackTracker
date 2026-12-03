export const shortDate = iso =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null

export function timeAgo(iso) {
  if (!iso) return ''
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 14) return 'Last week'
  return shortDate(iso)
}

export const errorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.error ?? (err?.response ? fallback : "Can't reach the server")
