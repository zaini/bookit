import config from '../../bookit.config.ts'
import { addDays, dateKey, instant, type Interval } from '../time.ts'
import type { Booking, Calendar } from './index.ts'

/**
 * A pretend calendar for trying bookit without any keys: a few made-up busy blocks each day, and bookings kept in
 * memory (they vanish when the server restarts). Set `calendar: 'google'` or `'microsoft'` in bookit.config.ts for real.
 */
const store = ((globalThis as { __bookitDemo?: Booking[] }).__bookitDemo ??= seed())

function seed(): Booking[] {
  const tz = config.owner.timeZone
  const today = dateKey(new Date(), tz)
  const at = (days: number, time: string, mins: number) => {
    const s = instant(addDays(today, days), time, tz)
    return { start: s.toISOString(), end: new Date(s.getTime() + mins * 60000).toISOString() }
  }
  return [
    { id: 'demo-1', link: config.links[0]?.slug ?? 'intro', title: config.links[0]?.title ?? 'Intro call', ...at(-3, '11:00', 30), name: 'Khalid Haddad', email: 'khalid@example.com', note: 'Referred by a friend.' },
    { id: 'demo-2', link: config.links[0]?.slug ?? 'intro', title: config.links[0]?.title ?? 'Intro call', ...at(-1, '15:00', 30), name: 'Sara Ibrahim', email: 'sara@example.com' },
    { id: 'demo-3', link: config.links[1]?.slug ?? 'intro', title: config.links[1]?.title ?? 'Intro call', ...at(1, '14:00', config.links[1]?.minutes ?? 30), name: 'Elena Rossi', email: 'elena@example.com', note: 'Interested in the investor portal.', joinUrl: 'https://meet.google.com/demo-demo-demo' },
    { id: 'demo-4', link: config.links[0]?.slug ?? 'intro', title: config.links[0]?.title ?? 'Intro call', ...at(2, '11:00', 30), name: 'Omar Khoury', email: 'omar@example.com', joinUrl: 'https://meet.google.com/demo-demo-demo' },
  ]
}

/** Same made-up blocks for the same day, so the page doesn't change on every refresh. */
function madeUpBusy(date: string): Interval[] {
  const n = [...date].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
  const tz = config.owner.timeZone
  const blocks: [string, number][] = [[['10:00', '11:30', '14:00'][n % 3]!, 60], [['15:00', '16:30', '12:00'][n % 4 === 0 ? 2 : n % 2]!, 30]]
  return blocks.map(([t, mins]) => { const s = instant(date, t, tz); return { start: s, end: new Date(s.getTime() + mins * 60000) } })
}

export function demo(): Calendar {
  return {
    async busy(from, to) {
      const tz = config.owner.timeZone
      const out: Interval[] = []
      for (let d = dateKey(from, tz); d <= dateKey(to, tz); d = addDays(d, 1)) out.push(...madeUpBusy(d))
      return [...out, ...store.map((b) => ({ start: new Date(b.start), end: new Date(b.end) }))]
    },
    async book(b) {
      const booking: Booking = { id: `demo-${Date.now()}`, link: b.link, title: b.title, start: b.start, end: b.end, name: b.name, email: b.email, note: b.note, joinUrl: b.location === 'meet' ? 'https://meet.google.com/demo-demo-demo' : b.location === 'teams' ? 'https://teams.microsoft.com/l/meetup-join/demo' : undefined }
      store.push(booking)
      return booking
    },
    async bookings(from, to) {
      return store.filter((b) => new Date(b.end) >= from && new Date(b.start) <= to).sort((a, z) => a.start.localeCompare(z.start))
    },
  }
}
