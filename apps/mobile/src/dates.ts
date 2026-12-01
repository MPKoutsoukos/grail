// Dates as the app shows them. `now` and `locale` are parameters so the tests don't depend on the
// clock or the phone's language.

const DAY = 86_400_000

/** "just now", "5 min ago", "3 h ago", "12 d ago", then the date. */
export function ago(time: number, now = Date.now(), locale?: string): string {
  const minutes = Math.round((now - time) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return new Date(time).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Browse's section titles: Today, Yesterday, This week, This month, or the month and year. */
export function dateGroup(time: number, now = new Date(), locale?: string): string {
  const date = new Date(time)
  const localDay = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / DAY)
  const daysAgo = localDay(now) - localDay(date)
  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  if (daysAgo < 7) return 'This week'
  if (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) return 'This month'
  return date.toLocaleDateString(locale, { month: 'long', year: 'numeric' })
}

export const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString()

/** The date in Read's margin: "3 Nov", with the year if it isn't this year. */
export function dayLabel(time: number, now = new Date(), locale?: string): string {
  const date = new Date(time)
  const sameYear = date.getFullYear() === now.getFullYear()
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}
