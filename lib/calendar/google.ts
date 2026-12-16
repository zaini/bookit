import type { Booking, Calendar, NewBooking } from './index.ts'
import { eventDescription, notifyList } from './index.ts'

/**
 * Google Calendar, with Meet links. Needs a Google Cloud OAuth client and a refresh token for the owner's account,
 * with the calendar scope. Environment variables:
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, and optionally GOOGLE_CALENDAR_ID (default 'primary').
 * Bookings are tagged with a private extended property (bookit=1) so the admin page can list them.
 *
 * Not yet tried against a real account: run through it once credentials exist.
 */
const API = 'https://www.googleapis.com/calendar/v3'

let cached: { token: string; until: number } | undefined
async function token() {
  if (cached && cached.until > Date.now() + 60000) return cached.token
  const env = (k: string) => process.env[k] ?? (() => { throw new Error(`Missing ${k}: set it to use the Google calendar`) })()
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), refresh_token: env('GOOGLE_REFRESH_TOKEN'), grant_type: 'refresh_token' }),
  })
  if (!res.ok) throw new Error(`Google sign-in failed: ${res.status} ${await res.text()}`)
  const j = (await res.json()) as { access_token: string; expires_in: number }
  cached = { token: j.access_token, until: Date.now() + j.expires_in * 1000 }
  return cached.token
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API + path, { ...init, headers: { authorization: `Bearer ${await token()}`, 'content-type': 'application/json', ...init.headers } })
  if (!res.ok) throw new Error(`Google Calendar ${res.status}: ${await res.text()}`)
  return (await res.json()) as T
}

const calendarId = () => encodeURIComponent(process.env.GOOGLE_CALENDAR_ID ?? 'primary')

type GEvent = {
  id: string; status: string; summary?: string; hangoutLink?: string; htmlLink?: string
  start: { dateTime?: string }; end: { dateTime?: string }
  extendedProperties?: { private?: Record<string, string> }
}

export function google(): Calendar {
  return {
    async busy(from, to) {
      const j = await api<{ calendars: Record<string, { busy: { start: string; end: string }[] }> }>('/freeBusy', {
        method: 'POST',
        body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: process.env.GOOGLE_CALENDAR_ID ?? 'primary' }] }),
      })
      return Object.values(j.calendars).flatMap((c) => c.busy).map((b) => ({ start: new Date(b.start), end: new Date(b.end) }))
    },
    async book(b) {
      const e = await api<GEvent>(`/calendars/${calendarId()}/events?conferenceDataVersion=1&sendUpdates=all`, {
        method: 'POST',
        body: JSON.stringify({
          summary: `${b.title}: ${b.name}`,
          description: eventDescription(b),
          start: { dateTime: b.start }, end: { dateTime: b.end },
          attendees: [{ email: b.email, displayName: b.name }],
          location: b.location === 'other' ? b.locationLabel : undefined,
          conferenceData: b.location === 'meet' ? { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } } : undefined,
          extendedProperties: { private: { bookit: '1', bookitLink: b.link, bookitName: b.name, bookitEmail: b.email, bookitNote: b.note ?? '', bookitTitle: b.title } },
        }),
      })
      const booking = fromEvent(e)!
      await notifyCopy(b, booking.joinUrl)
      return booking
    },
    async bookings(from, to) {
      const q = new URLSearchParams({ privateExtendedProperty: 'bookit=1', timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250' })
      const j = await api<{ items: GEvent[] }>(`/calendars/${calendarId()}/events?${q}`)
      return j.items.filter((e) => e.status !== 'cancelled').map(fromEvent).filter((x): x is Booking => !!x)
    },
  }
}

/**
 * Tells the notify addresses (config.notify, NOTIFY_EMAILS) about a booking with their own copy of the event, so the
 * guest's invite only ever lists the guest and the owner. The copy is marked free (it doesn't block time) and isn't
 * tagged as a booking, so it stays off the admin page. A failure here never fails the booking.
 */
async function notifyCopy(b: NewBooking, joinUrl?: string) {
  const to = notifyList().filter((e) => e !== b.email.toLowerCase())
  if (!to.length) return
  try {
    await api(`/calendars/${calendarId()}/events?sendUpdates=all`, {
      method: 'POST',
      body: JSON.stringify({
        summary: `Booked: ${b.title} with ${b.name}`,
        description: [`${b.name} <${b.email}> booked ${b.title}.`, b.note ? `\nThey wrote: ${b.note}` : '', joinUrl ? `\nJoin: ${joinUrl}` : ''].join('\n').trim(),
        start: { dateTime: b.start }, end: { dateTime: b.end },
        location: joinUrl,
        attendees: to.map((email) => ({ email })),
        guestsCanSeeOtherGuests: false,
        transparency: 'transparent',
        extendedProperties: { private: { bookitNotify: '1', bookitLink: b.link } },
      }),
    })
  } catch (e) {
    console.error('bookit: notifying extra addresses failed', e)
  }
}

function fromEvent(e: GEvent): Booking | undefined {
  const p = e.extendedProperties?.private
  if (!p || !e.start.dateTime || !e.end.dateTime) return undefined
  return { id: e.id, link: p.bookitLink ?? '', title: p.bookitTitle ?? e.summary ?? '', start: new Date(e.start.dateTime).toISOString(), end: new Date(e.end.dateTime).toISOString(), name: p.bookitName ?? '', email: p.bookitEmail ?? '', note: p.bookitNote || undefined, joinUrl: e.hangoutLink, calendarUrl: e.htmlLink }
}

