import Link from 'next/link'
import config from '@/bookit.config.ts'
import { mark, where } from '@/lib/site.ts'

/** The links page: every booking link in the config, as a plain list. */
export default function Home() {
  return (
    <main className="page" style={{ alignContent: 'center' }}>
      <div className="card links">
        <header>
          <div className="who"><span dangerouslySetInnerHTML={{ __html: mark(20) }} />{config.owner.name}{config.owner.tagline ? ` · ${config.owner.tagline}` : ''}</div>
          <h1 className="title">{config.site.title}</h1>
        </header>
        {config.links.map((l) => (
          <Link key={l.slug} href={`/${l.slug}`} className="row">
            <div>
              <div className="t">{l.title}</div>
              <div className="m">{l.minutes} minutes · {where(l)}</div>
              {l.description && <div className="m" style={{ marginTop: 2 }}>{l.description}</div>}
            </div>
            <span className="faint" aria-hidden>›</span>
          </Link>
        ))}
      </div>
      <p className="foot"><Link href="/changelog">What’s in bookit</Link></p>
    </main>
  )
}
