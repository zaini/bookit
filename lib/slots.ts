import type { Config, Link, Rules } from './types.ts'
import { addDays, dateKey, instant, overlaps, weekdayOf, type Interval } from './time.ts'

export type Slot = { start: string; end: string }

export const rulesFor = (config: Config, link: Link): Rules => ({ ...config.rules, ...link.rules })

/**
 * Every start time a guest may book for `link`, from `now` until the link's booking window closes, skipping anything
 * that overlaps a busy interval (with buffers). Slots are ISO instants; the page shows them in the guest's zone.
 */
export function slotsFor(config: Config, link: Link, busy: Interval[], now = new Date()): Slot[] {
  const r = rulesFor(config, link)
  const tz = config.owner.timeZone
  const step = (r.step ?? link.minutes) * 60000
  const earliest = now.getTime() + r.minNoticeHours * 3600000
  const latest = now.getTime() + r.maxDaysAhead * 86400000
  const out: Slot[] = []
  const today = dateKey(now, tz)
  for (let i = 0; i <= r.maxDaysAhead + 1; i++) {
    const date = addDays(today, i)
    const spans = config.overrides?.[date] ?? config.hours[weekdayOf(date)] ?? []
    for (const [from, to] of spans) {
      const open = instant(date, from, tz).getTime()
      const close = instant(date, to, tz).getTime()
      for (let t = open; t + link.minutes * 60000 <= close; t += step) {
        if (t < earliest || t > latest) continue
        const meeting = { start: new Date(t), end: new Date(t + link.minutes * 60000) }
        const guarded = { start: new Date(t - r.bufferBefore * 60000), end: new Date(meeting.end.getTime() + r.bufferAfter * 60000) }
        if (busy.some((b) => overlaps(guarded, b))) continue
        out.push({ start: meeting.start.toISOString(), end: meeting.end.toISOString() })
      }
    }
  }
  return out
}

/** Whether `start` is still a bookable slot: the server checks again right before booking. */
export function isBookable(config: Config, link: Link, busy: Interval[], start: string, now = new Date()) {
  return slotsFor(config, link, busy, now).some((s) => s.start === new Date(start).toISOString())
}
