/**
 * Time zone arithmetic with nothing but Intl. Instants are Date objects (UTC inside); a "wall time" is what a clock
 * reads in some zone. All availability is written as wall time in the owner's zone and compared as instants.
 */

export type Interval = { start: Date; end: Date }

const partsCache = new Map<string, Intl.DateTimeFormat>()
function fmt(timeZone: string) {
  let f = partsCache.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' })
    partsCache.set(timeZone, f)
  }
  return f
}

/** What a clock in `timeZone` reads at instant `d`. */
export function wall(d: Date, timeZone: string) {
  const p = Object.fromEntries(fmt(timeZone).formatToParts(d).map((x) => [x.type, x.value]))
  return {
    year: +p.year!, month: +p.month!, day: +p.day!, hour: +p.hour!, minute: +p.minute!, second: +p.second!,
    weekday: p.weekday!.toLowerCase().slice(0, 3) as 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun',
  }
}

/** Minutes `timeZone` is ahead of UTC at instant `d`. */
export function offset(d: Date, timeZone: string) {
  const w = wall(d, timeZone)
  return (Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000
}

/** The instant a clock in `timeZone` reads `date` (YYYY-MM-DD) at `time` (HH:MM). */
export function instant(date: string, time: string, timeZone: string) {
  const [y, mo, da] = date.split('-').map(Number)
  const [h, mi] = time.split(':').map(Number)
  const guess = Date.UTC(y!, mo! - 1, da!, h!, mi!)
  // Two passes settle the offset, also across a daylight-saving change.
  let t = guess - offset(new Date(guess), timeZone) * 60000
  t = guess - offset(new Date(t), timeZone) * 60000
  return new Date(t)
}

/** YYYY-MM-DD of instant `d` in `timeZone`. */
export function dateKey(d: Date, timeZone: string) {
  const w = wall(d, timeZone)
  return `${w.year}-${String(w.month).padStart(2, '0')}-${String(w.day).padStart(2, '0')}`
}

/** The date `n` days after `date` (YYYY-MM-DD), on the calendar, ignoring time zones. */
export function addDays(date: string, n: number) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d! + n)).toISOString().slice(0, 10)
}

/** Weekday of a calendar date. */
export function weekdayOf(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return (['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const)[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]!
}

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end
