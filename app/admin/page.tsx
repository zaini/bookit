import type { Metadata } from 'next'
import Link from 'next/link'
import { cookies } from 'next/headers'
import config from '@/bookit.config.ts'
import { calendar, calendarHome, type Booking } from '@/lib/calendar/index.ts'
import { COOKIE, MIN_LENGTH, password, passwordTooShort, signedIn } from '@/lib/session.ts'
import { mark } from '@/lib/site.ts'
import { addDays, dateKey, instant, wall, weekdayOf } from '@/lib/time.ts'
import type { Weekday } from '@/lib/types.ts'

export const metadata: Metadata = { title: `Bookings · ${config.site.title}`, robots: { index: false } }
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ error?: string; week?: string }> }

const tz = config.owner.timeZone
const zoneName = tz.split('/').at(-1)!.replaceAll('_', ' ')
const DAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en-GB', { timeZone: tz, ...o })
const hm = (iso: string) => fmt(iso, { hour: '2-digit', minute: '2-digit' })
const minutesOf = (t: string) => { const [h, m] = t.split(':').map(Number); return h! * 60 + m! }
/** Only follow links that are plain https, whatever the calendar hands back. */
const safe = (url?: string) => (url?.startsWith('https://') ? url : undefined)

/** "in 3 hours", "tomorrow", "in 5 days", "now". */
function relative(iso: string, now: Date) {
  const mins = Math.round((new Date(iso).getTime() - now.getTime()) / 60000)
  if (mins <= 0) return 'Now'
  if (mins < 60) return `In ${mins} min`
  if (mins < 24 * 60) return `In ${Math.round(mins / 60)} hours`
  const days = Math.round((Date.parse(dateKey(new Date(iso), tz)) - Date.parse(dateKey(now, tz))) / 86_400_000)
  return days === 1 ? 'Tomorrow' : `In ${days} days`
}

/** The admin page: sign in with the one password, then a week calendar and the bookings, all read from the calendar. */
export default async function Admin({ searchParams }: Props) {
  const { error, week } = await searchParams
  const authed = signedIn((await cookies()).get(COOKIE)?.value)
  if (!authed) return <SignIn error={error} />

  const now = new Date()
  let list: Booking[] = []
  let failed = false
  try {
    list = await calendar().bookings(new Date(now.getTime() - 90 * 86_400_000), new Date(now.getTime() + 365 * 86_400_000))
  } catch (e) {
    console.error('bookit: listing bookings failed', e)
    failed = true
  }
  const upcoming = list.filter((b) => new Date(b.end) >= now)
  const past = list.filter((b) => new Date(b.end) < now).reverse()
  const next = upcoming[0]
  const linkTitle = (b: Booking) => config.links.find((l) => l.slug === b.link)?.title ?? b.title

  // The week shown: ?week=YYYY-MM-DD (any day in it), else this week. Monday first.
  const today = dateKey(now, tz)
  const anchor = week && /^\d{4}-\d{2}-\d{2}$/.test(week) ? week : today
  const monday = addDays(anchor, -DAYS.indexOf(weekdayOf(anchor)))
  const dates = DAYS.map((_, i) => addDays(monday, i))
  const inWeek = list.filter((b) => dates.includes(dateKey(new Date(b.start), tz)))
  const thisWeek = DAYS.map((_, i) => addDays(addDays(today, -DAYS.indexOf(weekdayOf(today))), i))
  const thisWeekCount = upcoming.filter((b) => thisWeek.includes(dateKey(new Date(b.start), tz))).length

  // Rows from the earliest opening hour to the latest closing one (stretched for any booking outside them).
  const spans = Object.values(config.hours).flat()
  let from = Math.min(...spans.map(([s]) => minutesOf(s)), 9 * 60)
  let to = Math.max(...spans.map(([, e]) => minutesOf(e)), 17 * 60)
  for (const b of inWeek) { const s = wall(new Date(b.start), tz), e = wall(new Date(b.end), tz); from = Math.min(from, s.hour * 60); to = Math.max(to, e.hour * 60 + e.minute) }
  from = Math.floor(from / 60) * 60; to = Math.ceil(to / 60) * 60
  const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, i) => from / 60 + i)
  const pct = (m: number) => `${((m - from) / (to - from)) * 100}%`
  const span = (a: number, b: number) => ({ top: pct(a), height: `${((b - a) / (to - from)) * 100}%` })
  const label = (d: string, o: Intl.DateTimeFormatOptions) => fmt(instant(d, '12:00', tz).toISOString(), o)
  const weekLabel = `${label(dates[0]!, { day: 'numeric', month: 'short' })} – ${label(dates[6]!, { day: 'numeric', month: 'short', year: 'numeric' })}`

  return (
    <main className="page" style={{ placeItems: 'start center' }}>
      <div className="admin">
        <header className="admin-top">
          <div className="who"><span dangerouslySetInnerHTML={{ __html: mark(22) }} /><b style={{ fontWeight: 500, color: 'var(--ink)', fontSize: 17 }}>Bookings</b><span>· {config.owner.name}</span></div>
          <div style={{ display: 'flex', gap: 8 }}>
            {calendarHome && <a className="btn ghost sm" href={calendarHome.url} target="_blank" rel="noreferrer">Open {calendarHome.label} ↗</a>}
            <form method="post" action="/admin/logout"><button className="btn ghost sm">Sign out</button></form>
          </div>
        </header>

        {failed && <p className="card notice error">The calendar isn’t answering, so bookings can’t be listed right now.</p>}

        <section className="admin-summary">
          <div className="card next">
            <div className="label">Next up</div>
            {next ? <>
              <div className="next-when">{relative(next.start, now)}</div>
              <div className="next-who">{next.name} <span className="soft">· {linkTitle(next)}</span></div>
              <div className="soft num">{fmt(next.start, { weekday: 'long', day: 'numeric', month: 'long' })}, {hm(next.start)}–{hm(next.end)}</div>
              {next.note && <div className="bnote">“{next.note}”</div>}
              <div className="next-actions">
                {safe(next.joinUrl) && <a className="btn sm" href={safe(next.joinUrl)} target="_blank" rel="noreferrer">Join</a>}
                {safe(next.calendarUrl) && <a className="btn ghost sm" href={safe(next.calendarUrl)} target="_blank" rel="noreferrer">Open in calendar ↗</a>}
                <a className="btn ghost sm" href={`mailto:${next.email}`}>Email {next.name.split(' ')[0]}</a>
              </div>
            </> : <div className="soft" style={{ marginTop: 10 }}>Nothing booked yet. Share <Link href="/">your booking page</Link>.</div>}
          </div>
          <div className="card stat"><div className="label">This week</div><div className="stat-n num">{thisWeekCount}</div><div className="soft">still to come</div></div>
          <div className="card stat"><div className="label">Upcoming</div><div className="stat-n num">{upcoming.length}</div><div className="soft">in total</div></div>
          <div className="card stat"><div className="label">Past 90 days</div><div className="stat-n num">{past.length}</div><div className="soft">meetings</div></div>
        </section>

        <section className="card week-card">
          <header className="week-head">
            <b style={{ fontWeight: 500 }}>{weekLabel}</b>
            <div className="nav">
              <Link aria-label="Previous week" href={`/admin?week=${addDays(monday, -7)}`}>‹</Link>
              <Link className="today-link" href="/admin">Today</Link>
              <Link aria-label="Next week" href={`/admin?week=${addDays(monday, 7)}`}>›</Link>
            </div>
          </header>
          <div className="wk">
            <div className="wk-hours"><div className="wk-label" /><div className="wk-col">{hours.map((h) => <div key={h} style={{ top: pct(h * 60) }}>{String(h).padStart(2, '0')}:00</div>)}</div></div>
            {dates.map((d, i) => {
              const openSpans = config.overrides?.[d] ?? config.hours[DAYS[i]!] ?? []
              const items = inWeek.filter((b) => dateKey(new Date(b.start), tz) === d)
              const nowMin = d === today ? (() => { const w = wall(now, tz); return w.hour * 60 + w.minute })() : -1
              return (
                <div key={d} className={`wk-day ${d === today ? 'is-today' : ''}`}>
                  <div className="wk-label"><span>{label(d, { weekday: 'short' })}</span><b className="num">{+d.slice(8)}</b></div>
                  <div className="wk-col">
                    {hours.map((h) => <div key={h} className="wk-line" style={{ top: pct(h * 60) }} />)}
                    {openSpans.map(([s, e]) => <div key={s} className="wk-open" style={span(minutesOf(s), minutesOf(e))} />)}
                    {nowMin >= from && nowMin <= to && <div className="wk-now" style={{ top: pct(nowMin) }} />}
                    {items.map((b) => {
                      const s = wall(new Date(b.start), tz), e = wall(new Date(b.end), tz)
                      const url = safe(b.calendarUrl)
                      const short = (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000 < 45
                      return (
                        <a key={b.id} href={url ?? `#b-${b.id}`} {...(url ? { target: '_blank', rel: 'noreferrer' } : {})} className={`wk-ev ${short ? 'short' : ''} ${new Date(b.end) < now ? 'past' : ''}`} style={span(s.hour * 60 + s.minute, e.hour * 60 + e.minute)} title={`${b.name}, ${hm(b.start)}–${hm(b.end)}`}>
                          {short ? <span className="num"><b>{hm(b.start)}</b> {b.name}</span> : <><b>{b.name}</b><span className="num">{hm(b.start)} · {linkTitle(b)}</span></>}
                        </a>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="wk-key soft"><span className="key-open" />Open hours<span className="key-ev" />Booked through bookit<span style={{ marginLeft: 'auto' }}>Times in {zoneName}</span></div>
        </section>

        <BookingList title="Upcoming" items={upcoming} empty="Nothing booked yet." now={now} linkTitle={linkTitle} />
        <BookingList title="Past 90 days" items={past} empty="No past bookings." now={now} linkTitle={linkTitle} />
      </div>
    </main>
  )
}

function BookingList({ title, items, empty, now, linkTitle }: { title: string; items: Booking[]; empty: string; now: Date; linkTitle: (b: Booking) => string }) {
  return (
    <section className="card blist">
      <h2>{title} <span className="faint num">{items.length}</span></h2>
      {items.length ? items.map((b) => {
        const isPast = new Date(b.end) < now
        return (
          <div key={b.id} id={`b-${b.id}`} className={`brow ${isPast ? 'past' : ''}`}>
            <div className="bdate"><span>{fmt(b.start, { month: 'short' })}</span><b className="num">{fmt(b.start, { day: 'numeric' })}</b></div>
            <div className="bmain">
              <div><b>{b.name}</b> <span className="soft">· {linkTitle(b)}</span></div>
              <div className="soft num" style={{ fontSize: 14 }}>{fmt(b.start, { weekday: 'long' })}, {hm(b.start)}–{hm(b.end)} · <a href={`mailto:${b.email}`}>{b.email}</a></div>
              {b.note && <div className="bnote">“{b.note}”</div>}
            </div>
            <div className="bact">
              {!isPast && safe(b.joinUrl) && <a className="btn sm" href={safe(b.joinUrl)} target="_blank" rel="noreferrer">Join</a>}
              {safe(b.calendarUrl) && <a className="btn ghost sm" href={safe(b.calendarUrl)} target="_blank" rel="noreferrer">Calendar ↗</a>}
            </div>
          </div>
        )
      }) : <p className="empty">{empty}</p>}
    </section>
  )
}

function SignIn({ error }: { error?: string }) {
  return (
    <main className="page">
      <div className="card" style={{ width: '100%', maxWidth: 400 }}>
        <div className="state" style={{ textAlign: 'left', justifyItems: 'stretch' }}>
          <div className="who"><span dangerouslySetInnerHTML={{ __html: mark(20) }} />{config.owner.name}</div>
          <h1 className="title" style={{ marginTop: 4 }}>Bookings</h1>
          {password() ? (
            <form method="post" action="/admin/login" style={{ display: 'grid', gap: 12, marginTop: 6 }}>
              <label className="field">Password<input name="password" type="password" required autoFocus autoComplete="current-password" /></label>
              {error === 'wrong' && <p className="error">That password isn’t right.</p>}
              {error === 'slow' && <p className="error">Too many tries. Wait a few minutes.</p>}
              <button className="btn">Sign in</button>
            </form>
          ) : (
            <p className="soft" style={{ fontSize: 14 }}>{passwordTooShort() ? <>The admin page is off: <code>ADMIN_PASSWORD</code> needs at least {MIN_LENGTH} characters.</> : <>The admin page is off. Set <code>ADMIN_PASSWORD</code> (at least {MIN_LENGTH} characters) in the environment to turn it on.</>}</p>
          )}
        </div>
      </div>
    </main>
  )
}
