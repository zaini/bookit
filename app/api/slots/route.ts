import config from '@/bookit.config.ts'
import { calendar } from '@/lib/calendar/index.ts'
import { rulesFor, slotsFor } from '@/lib/slots.ts'
import { findLink } from '@/lib/site.ts'
import { allow, ipOf } from '@/lib/guard.ts'

export const dynamic = 'force-dynamic'

/** GET /api/slots?link=intro → the open start times for that link, as ISO instants. */
export async function GET(req: Request) {
  if (!allow(`slots:${ipOf(req)}`, 60, 60_000)) return Response.json({ error: 'Too many requests. Try again in a minute.' }, { status: 429 })
  const link = findLink(new URL(req.url).searchParams.get('link') ?? '')
  if (!link) return Response.json({ error: 'No such link' }, { status: 404 })
  const now = new Date()
  const until = new Date(now.getTime() + (rulesFor(config, link).maxDaysAhead + 2) * 86_400_000)
  try {
    const busy = await calendar().busy(now, until)
    return Response.json({ slots: slotsFor(config, link, busy, now) }, { headers: { 'cache-control': 'no-store' } })
  } catch (e) {
    console.error('bookit: reading the calendar failed', e)
    return Response.json({ error: 'The calendar isn’t answering.' }, { status: 502 })
  }
}
