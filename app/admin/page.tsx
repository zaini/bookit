import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import config from '@/bookit.config.ts'
import { calendar, type Booking } from '@/lib/calendar/index.ts'
import { COOKIE, MIN_LENGTH, password, passwordTooShort, signedIn } from '@/lib/session.ts'
import { horizon, mark } from '@/lib/site.ts'

export const metadata: Metadata = { title: `Bookings · ${config.site.title}`, robots: { index: false } }
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ error?: string }> }

const when = (iso: string, end: string) => {
  const o = { timeZone: config.owner.timeZone }
  const d = new Date(iso).toLocaleDateString('en-GB', { ...o, weekday: 'short', day: 'numeric', month: 'short' })
  const t = (x: string) => new Date(x).toLocaleTimeString('en-GB', { ...o, hour: '2-digit', minute: '2-digit' })
  return `${d}, ${t(iso)}–${t(end)}`
}

/** The admin page: sign in with the one password, then a list of bookings read back from the calendar. */
export default async function Admin({ searchParams }: Props) {
  const { error } = await searchParams
  const authed = signedIn((await cookies()).get(COOKIE)?.value)

  if (!authed) {
    return (
      <main className="page">
        <div className="card" style={{ width: '100%', maxWidth: 400 }}>
          <div className="state" style={{ textAlign: 'left', justifyItems: 'stretch' }}>
            <div className="who">{<span dangerouslySetInnerHTML={{ __html: mark(20) }} />}{config.owner.name}</div>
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
            <div className="art" dangerouslySetInnerHTML={{ __html: horizon() }} />
          </div>
        </div>
      </main>
    )
  }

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
  const title = (slug: string, fallback: string) => config.links.find((l) => l.slug === slug)?.title ?? fallback

  const table = (rows: Booking[], empty: string) => rows.length ? (
    <table>
      <thead><tr><th>Guest</th><th>Link</th><th>When ({config.owner.timeZone.split('/').at(-1)?.replaceAll('_', ' ')})</th><th>Note</th></tr></thead>
      <tbody>{rows.map((b) => (
        <tr key={b.id}>
          <td>{b.name}<div className="soft" style={{ fontSize: 13 }}><a href={`mailto:${b.email}`}>{b.email}</a></div></td>
          <td>{title(b.link, b.title)}{b.joinUrl?.startsWith('https://') && <div style={{ fontSize: 13 }}><a href={b.joinUrl} target="_blank" rel="noreferrer" className="soft">Join link</a></div>}</td>
          <td className="num">{when(b.start, b.end)}</td>
          <td className="soft">{b.note ?? '—'}</td>
        </tr>
      ))}</tbody>
    </table>
  ) : <p className="empty">{empty}</p>

  return (
    <main className="page" style={{ placeItems: 'start center' }}>
      <div className="card admin">
        <header>
          <div className="who"><span dangerouslySetInnerHTML={{ __html: mark(20) }} /><b style={{ fontWeight: 500, color: 'var(--ink)' }}>Bookings</b></div>
          <form method="post" action="/admin/logout"><button className="btn ghost" style={{ padding: '7px 14px', fontSize: 14 }}>Sign out</button></form>
        </header>
        {failed && <p className="empty error">The calendar isn’t answering, so bookings can’t be listed right now.</p>}
        <h2>Upcoming · {upcoming.length}</h2>
        {table(upcoming, 'Nothing booked yet.')}
        <h2>Past 90 days · {past.length}</h2>
        {table(past, 'No past bookings.')}
      </div>
    </main>
  )
}
