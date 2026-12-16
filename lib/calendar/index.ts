import config from '../../bookit.config.ts'
import type { Interval } from '../time.ts'
import { demo } from './demo.ts'
import { google } from './google.ts'
import { microsoft } from './microsoft.ts'

/** A booking as bookit sees it. It is stored on the calendar event itself, so there is no database. */
export type Booking = {
  id: string
  /** The link's slug. */
  link: string
  title: string
  start: string
  end: string
  name: string
  email: string
  note?: string
  /** The Meet or Teams address, when the calendar made one. */
  joinUrl?: string
  /** The event in the owner's own calendar (Google or Outlook on the web). */
  calendarUrl?: string
}

export type NewBooking = Omit<Booking, 'id' | 'joinUrl' | 'calendarUrl'> & { location: 'meet' | 'teams' | 'other'; locationLabel?: string; description: string }

/**
 * The text of the copy sent to notify addresses. It goes out from the owner's calendar, so no free text from the
 * guest goes in it: the name is cut down to letters, spaces, hyphens and apostrophes, and the note stays on the admin
 * page.
 */
export function notifyText(b: NewBooking, joinUrl?: string) {
  const name = b.name.normalize('NFKC').replace(/[^\p{L}\p{M} '-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Someone'
  return [
    `${name} (${b.email}) booked ${b.title}.`,
    b.note ? '\nThey left a note: read it on the admin page.' : '',
    joinUrl ? `\nJoin: ${joinUrl}` : '',
    `\nAll bookings: ${config.site.url}/admin`,
  ].join('\n').trim()
}

/** Everyone told about each booking besides the guest: config.notify plus NOTIFY_EMAILS, without duplicates. */
export const notifyList = () => [...new Set([...(config.notify ?? []), ...(process.env.NOTIFY_EMAILS ?? '').split(',')].map((e) => e.trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)))]

/** What bookit needs from a calendar. Add a provider by implementing these three and listing it below. */
export interface Calendar {
  /** Times the owner is busy between `from` and `to`. */
  busy(from: Date, to: Date): Promise<Interval[]>
  /** Puts the meeting on the owner's calendar and invites the guest. */
  book(b: NewBooking): Promise<Booking>
  /** Meetings bookit made between `from` and `to`, for the admin page. */
  bookings(from: Date, to: Date): Promise<Booking[]>
}

const providers = { demo, google, microsoft } satisfies Record<typeof config.calendar, () => Calendar>
export const calendar = (): Calendar => providers[config.calendar]()

/** The owner's calendar on the web, for the admin page's "Open calendar" button. */
export const calendarHome = { demo: undefined, google: { label: 'Google Calendar', url: 'https://calendar.google.com/calendar/r/week' }, microsoft: { label: 'Outlook', url: 'https://outlook.live.com/calendar/0/view/week' } }[config.calendar]

/**
 * Text for the event description, which the guest also sees in their invite. Only the owner's own words go here:
 * the guest's note stays on the owner's side (stored on the event, shown on the admin page), so nobody can use a
 * booking to send their own text to someone else's inbox from the owner's address.
 */
export function eventDescription(b: NewBooking) {
  return [b.description, '', 'Booked with bookit.'].join('\n').trim()
}
