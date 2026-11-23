// Dates are stored as local calendar days in ISO form (YYYY-MM-DD) so they sort as strings.
const pad = (value: number) => String(value).padStart(2, '0')

export const toISO = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const parseISO = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const todayISO = () => toISO(new Date())

export const addDays = (iso: string, days: number) => {
  const date = parseISO(iso)
  date.setDate(date.getDate() + days)
  return toISO(date)
}

/** Monday-first grid of ISO days covering the whole month ("YYYY-MM"), padded with neighbouring days. */
export function monthGrid(month: string) {
  const first = parseISO(`${month}-01`)
  const offset = (first.getDay() + 6) % 7
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7
  const start = toISO(new Date(first.getFullYear(), first.getMonth(), 1 - offset))
  return Array.from({ length: cells }, (_, index) => addDays(start, index))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Converts old free-text due dates ("Nov 14", "Today") from earlier Planora versions. */
export function legacyDate(value: string | undefined, year = 2026) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const match = value ? /^([A-Z][a-z]{2}) (\d{1,2})$/.exec(value) : null
  const month = match ? MONTHS.indexOf(match[1]) : -1
  return month >= 0 ? `${year}-${pad(month + 1)}-${pad(Number(match![2]))}` : todayISO()
}
