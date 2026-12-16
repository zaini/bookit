import type { Booking, Calendar, NewBooking } from './index.ts'
import { eventDescription, notifyList } from './index.ts'

/**
 * Outlook / Microsoft 365, with Teams links, through Microsoft Graph. Needs an app registration in the Azure portal
 * (allowing personal accounts if it's an Outlook.com address) and a refresh token with Calendars.ReadWrite and
 * offline_access. Environment variables:
 *   MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, MICROSOFT_REFRESH_TOKEN, and optionally MICROSOFT_TENANT
 *   ('common' by default; 'consumers' for personal Outlook accounts only).
 * Bookings carry the category "bookit" and a hidden property with the guest's details, so the admin page can list them.
 *
 * Not yet tried against a real account: run through it once credentials exist. Teams links on personal Outlook
 * accounts may need onlineMeetingProvider 'teamsForBusiness' swapped for what the account supports.
 */
const API = 'https://graph.microsoft.com/v1.0'
const PROP = 'String {6d0e5b1c-4b1e-4f0e-9a43-1f2c6b7e8a90} Name bookit'

let cached: { token: string; until: number } | undefined
async function token() {
  if (cached && cached.until > Date.now() + 60000) return cached.token
  const env = (k: string) => process.env[k] ?? (() => { throw new Error(`Missing ${k}: set it to use the Microsoft calendar`) })()
  const tenant = process.env.MICROSOFT_TENANT ?? 'common'
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env('MICROSOFT_CLIENT_ID'), client_secret: env('MICROSOFT_CLIENT_SECRET'), refresh_token: env('MICROSOFT_REFRESH_TOKEN'), grant_type: 'refresh_token', scope: 'offline_access Calendars.ReadWrite' }),
  })
  if (!res.ok) throw new Error(`Microsoft sign-in failed: ${res.status} ${await res.text()}`)
  const j = (await res.json()) as { access_token: string; expires_in: number }
  cached = { token: j.access_token, until: Date.now() + j.expires_in * 1000 }
  return cached.token
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API + path, { ...init, headers: { authorization: `Bearer ${await token()}`, 'content-type': 'application/json', prefer: 'outlook.timezone="UTC"', ...init.headers } })
  if (!res.ok) throw new Error(`Microsoft Graph ${res.status}: ${await res.text()}`)
  return (await res.json()) as T
}

type MEvent = {
  id: string; subject?: string; showAs?: string; isCancelled?: boolean; categories?: string[]; webLink?: string
  start: { dateTime: string }; end: { dateTime: string }
  onlineMeeting?: { joinUrl?: string }
  singleValueExtendedProperties?: { id: string; value: string }[]
}
const utc = (s: string) => new Date(s.endsWith('Z') ? s : `${s}Z`)

async function view(from: Date, to: Date, extra = '') {
  const q = new URLSearchParams({ startDateTime: from.toISOString(), endDateTime: to.toISOString(), $top: '500', $select: 'id,subject,showAs,isCancelled,categories,start,end,onlineMeeting,webLink' })
  return (await api<{ value: MEvent[] }>(`/me/calendarView?${q}${extra}`)).value
}

/**
 * Tells the notify addresses about a booking with their own copy of the event, so the guest's invite only lists the
 * guest and the owner. The copy shows as free and has its own category, so it neither blocks time nor shows on the
 * admin page. A failure here never fails the booking.
 */
async function notifyCopy(b: NewBooking, joinUrl?: string) {
  const to = notifyList().filter((e) => e !== b.email.toLowerCase())
  if (!to.length) return
  try {
    await api('/me/events', {
      method: 'POST',
      body: JSON.stringify({
        subject: `Booked: ${b.title} with ${b.name}`,
        body: { contentType: 'text', content: [`${b.name} <${b.email}> booked ${b.title}.`, b.note ? `\nThey wrote: ${b.note}` : '', joinUrl ? `\nJoin: ${joinUrl}` : ''].join('\n').trim() },
        start: { dateTime: b.start.replace(/Z$/, ''), timeZone: 'UTC' }, end: { dateTime: b.end.replace(/Z$/, ''), timeZone: 'UTC' },
        location: joinUrl ? { displayName: joinUrl } : undefined,
        attendees: to.map((address) => ({ emailAddress: { address }, type: 'required' })),
        hideAttendees: true,
        showAs: 'free',
        categories: ['bookit-notify'],
      }),
    })
  } catch (e) {
    console.error('bookit: notifying extra addresses failed', e)
  }
}

export function microsoft(): Calendar {
  return {
    async busy(from, to) {
      const events = await view(from, to)
      return events.filter((e) => !e.isCancelled && e.showAs !== 'free').map((e) => ({ start: utc(e.start.dateTime), end: utc(e.end.dateTime) }))
    },
    async book(b) {
      const e = await api<MEvent>('/me/events', {
        method: 'POST',
        body: JSON.stringify({
          subject: `${b.title}: ${b.name}`,
          body: { contentType: 'text', content: eventDescription(b) },
          start: { dateTime: b.start.replace(/Z$/, ''), timeZone: 'UTC' }, end: { dateTime: b.end.replace(/Z$/, ''), timeZone: 'UTC' },
          attendees: [{ emailAddress: { address: b.email, name: b.name }, type: 'required' }],
          location: b.location === 'other' ? { displayName: b.locationLabel } : undefined,
          isOnlineMeeting: b.location === 'teams',
          onlineMeetingProvider: b.location === 'teams' ? 'teamsForBusiness' : undefined,
          categories: ['bookit'],
          singleValueExtendedProperties: [{ id: PROP, value: JSON.stringify({ link: b.link, name: b.name, email: b.email, note: b.note ?? '', title: b.title }) }],
        }),
      })
      await notifyCopy(b, e.onlineMeeting?.joinUrl)
      return { id: e.id, link: b.link, title: b.title, start: b.start, end: b.end, name: b.name, email: b.email, note: b.note, joinUrl: e.onlineMeeting?.joinUrl, calendarUrl: e.webLink }
    },
    async bookings(from, to) {
      const events = await view(from, to, `&$expand=${encodeURIComponent(`singleValueExtendedProperties($filter=id eq '${PROP}')`)}`)
      return events.filter((e) => !e.isCancelled && e.categories?.includes('bookit')).map((e) => {
        let p: Record<string, string> = {}
        try { p = JSON.parse(e.singleValueExtendedProperties?.[0]?.value ?? '{}') } catch { /* an event someone tagged by hand */ }
        return { id: e.id, link: p.link ?? '', title: p.title ?? e.subject ?? '', start: utc(e.start.dateTime).toISOString(), end: utc(e.end.dateTime).toISOString(), name: p.name ?? '', email: p.email ?? '', note: p.note || undefined, joinUrl: e.onlineMeeting?.joinUrl, calendarUrl: e.webLink }
      })
    },
  }
}
