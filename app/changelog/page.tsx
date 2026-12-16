import type { Metadata } from 'next'
import Link from 'next/link'
import config from '@/bookit.config.ts'
import { features, releases } from '@/lib/changelog.ts'
import { mark } from '@/lib/site.ts'

export const metadata: Metadata = { title: `What’s in bookit · ${config.site.title}`, robots: { index: false } }

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** /changelog: everything bookit does, and what changed in each release. */
export default function Changelog() {
  return (
    <main className="page" style={{ placeItems: 'start center' }}>
      <div className="changelog">
        <header className="cl-head">
          <div className="who"><span dangerouslySetInnerHTML={{ __html: mark(22) }} />bookit</div>
          <h1 className="title" style={{ fontSize: 34 }}>What’s in bookit</h1>
          <p className="soft">A booking page you configure in code. Everything it does today, and what changed when.</p>
        </header>

        <section className="card cl-card">
          <h2>Features</h2>
          <div className="cl-groups">
            {features.map((g) => (
              <div key={g.group} className="cl-group">
                <h3>{g.group}</h3>
                <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="card cl-card">
          <h2>Changelog</h2>
          {releases.map((r) => (
            <article key={r.version} className="cl-release">
              <div className="cl-meta"><b className="num">{r.version}</b><span className="soft">{day(r.date)}</span></div>
              <div>
                <h3>{r.title}</h3>
                <ul>{r.changes.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            </article>
          ))}
        </section>

        <p className="soft" style={{ fontSize: 14, textAlign: 'center' }}><Link href="/">Back to booking</Link></p>
      </div>
    </main>
  )
}
