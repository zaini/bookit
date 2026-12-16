import config from '@/bookit.config.ts'
import { calendar } from '@/lib/calendar/index.ts'
import { isBookable, rulesFor } from '@/lib/slots.ts'
import { findLink } from '@/lib/site.ts'
import { allow, ipOf } from '@/lib/guard.ts'

export const dynamic = 'force-dynamic'

/** Ordinary addresses only: no slashes, colons or other characters that could turn an address into a link. */
const EMAIL = /^[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.)+[A-Za-z]{2,24}$/
const fail = (error: string, status = 400) => Response.json({ error }, { status })

/** POST /api/book { link, start, name, email, note?, company? } → puts the meeting on the calendar. */
export async function POST(req: Request) {
  if (!allow(`book:${ipOf(req)}`, 5, 10 * 60_000)) return fail('Too many bookings from here. Try again later.', 429)
  let body: Record<string, unknown>
  try { body = await req.json() } catch { return fail('Bad request') }
  const s = (k: string, max: number) => (typeof body[k] === 'string' ? (body[k] as string).trim().slice(0, max) : '')

  const link = findLink(s('link', 80))
  if (!link) return fail('No such link', 404)
  // Invites go out from the owner's address, so the guest's name is kept plain: no links, no line breaks.
  const name = s('name', 120).replace(/[\r\n\t]+/g, ' ').replace(/(https?:\/\/|www\.)\S*/gi, '').replace(/[<>]/g, '').trim(), email = s('email', 200), note = s('note', 1000), start = s('start', 40)
  // The hidden "company" field: people never see it, bots fill it in. Pretend it worked and book nothing.
  if (s('company', 200)) return Response.json({ booking: { start, end: start } })
  if (!name) return fail('Please add your name.')
  if (!EMAIL.test(email)) return fail('Please check your email address.')
  if (Number.isNaN(Date.parse(start))) return fail('Please pick a time.')

  const cal = calendar()
  const now = new Date()
  try {
    // Check again right before booking: the time may have gone since the page loaded.
    const busy = await cal.busy(now, new Date(now.getTime() + (rulesFor(config, link).maxDaysAhead + 2) * 86_400_000))
    if (!isBookable(config, link, busy, start, now)) return fail('That time was just taken. Please pick another.', 409)
    // A cap on real bookings for the whole site, whatever the IP: guests never come close to it, a flood of fake ones does.
    if (!allow('book:all', 20, 60 * 60_000)) return fail('Bookings are paused for a little while. Please try again later.', 429)
    const begin = new Date(start)
    const end = new Date(begin.getTime() + link.minutes * 60_000)
    const location = link.location === 'meet' || link.location === 'teams' ? link.location : 'other'
    const booking = await cal.book({
      link: link.slug, title: link.title, start: begin.toISOString(), end: end.toISOString(), name, email, note: note || undefined,
      location, locationLabel: link.location === 'phone' ? 'Phone call' : typeof link.location === 'object' ? link.location.label : undefined,
      description: link.description ?? '',
    })
    return Response.json({ booking: { start: booking.start, end: booking.end, joinUrl: booking.joinUrl } })
  } catch (e) {
    console.error('bookit: booking failed', e)
    return fail('The calendar didn’t accept the booking. Please try again.', 502)
  }
}
