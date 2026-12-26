const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const UNITS = [
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
]

const WEEK = 7 * 86400

/**
 * Short, human time for posts and comments:
 * "just now", "5 minutes ago", "yesterday", "3 days ago", then a date ("Dec 12").
 */
export function timeAgo(value, now = Date.now()) {
  const date = new Date(value)
  const seconds = Math.trunc((date.getTime() - now) / 1000)
  const abs = Math.abs(seconds)

  if (Number.isNaN(abs)) return ''
  if (abs < 60) return 'just now'

  if (abs < WEEK) {
    for (const [unit, size] of UNITS) {
      if (abs >= size) return relative.format(Math.trunc(seconds / size), unit)
    }
  }

  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/** Full date and time, for tooltips: "Dec 26, 2026, 11:05 AM". */
export function fullDate(value) {
  return new Date(value).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}
