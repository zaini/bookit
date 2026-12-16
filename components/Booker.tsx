'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Look } from '@/lib/types.ts'
import type { Slot } from '@/lib/slots.ts'

export type BookerLink = { slug: string; title: string; description?: string; minutes: number; where: string; question?: string }
type Props = { link: BookerLink; owner: { name: string; tagline?: string }; look: Look; mark: string }
type Booked = { start: string; end: string; joinUrl?: string }

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** The guest's calendar date (YYYY-MM-DD) for an instant, in their chosen time zone. */
const dayOf = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
const timeOf = (iso: string, tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
const hourOf = (iso: string, tz: string) => +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date(iso))
const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortDay = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })
const addDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const monthOf = (date: string) => date.slice(0, 7)
const addMonths = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y!, m! - 1 + n, 1)); return d.toISOString().slice(0, 7) }

export function Booker({ link, owner, look, mark }: Props) {
  const [tz, setTz] = useState('UTC')
  const [slots, setSlots] = useState<Slot[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [day, setDay] = useState<string | null>(null)
  const [month, setMonth] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [step, setStep] = useState<'pick' | 'form' | 'done'>('pick')
  const [booked, setBooked] = useState<Booked | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [offset, setOffset] = useState(0)

  useEffect(() => { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC') }, [])
  useEffect(() => {
    fetch(`/api/slots?link=${encodeURIComponent(link.slug)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((j: { slots: Slot[] }) => setSlots(j.slots))
      .catch(() => setFailed(true))
  }, [link.slug])

  /** Slots grouped by the guest's date. */
  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>()
    for (const s of slots ?? []) { const d = dayOf(s.start, tz); m.set(d, [...(m.get(d) ?? []), s]) }
    return m
  }, [slots, tz])
  const days = [...byDay.keys()].sort()

  // Start on the first open day; keep the choice valid when the time zone changes.
  useEffect(() => {
    if (!days.length) return
    if (!day || !byDay.has(day)) { setDay(days[0]!); setMonth(monthOf(days[0]!)); setTime(null) }
  }, [days.join(), tz])

  const pick = (d: string) => { setDay(d); setTime(null) }
  const chosen = slots?.find((s) => s.start === time)
  const toForm = () => { if (chosen) { setStep('form'); setError('') } }

  async function book(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!chosen) return
    const f = new FormData(e.currentTarget)
    setSending(true); setError('')
    try {
      const r = await fetch('/api/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ link: link.slug, start: chosen.start, name: f.get('name'), email: f.get('email'), note: f.get('note') || undefined, company: f.get('company') || undefined }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error ?? 'Something went wrong. Please try again.')
      setBooked(j.booking); setStep('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      // The time may have just been taken: refresh what's open.
      fetch(`/api/slots?link=${encodeURIComponent(link.slug)}`, { cache: 'no-store' }).then((r) => r.json()).then((j) => setSlots(j.slots)).catch(() => {})
    } finally { setSending(false) }
  }

  const when = (s: { start: string; end: string }) => `${longDate(dayOf(s.start, tz))}, ${timeOf(s.start, tz)}–${timeOf(s.end, tz)}`
  const Mark = <span dangerouslySetInnerHTML={{ __html: mark }} />

  const details = (
    <section className="details">
      <div className="who">{Mark}<span>{owner.name}{owner.tagline ? ` · ${owner.tagline}` : ''}</span></div>
      <h1 className="title">{link.title}</h1>
      <div className="meta">
        <span><Icon d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />{link.minutes} minutes</span>
        <span><Icon d="M15 10l5-3v10l-5-3M4 6h11v12H4z" />{link.where}</span>
        <span className="tz"><Icon d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          <select value={tz} onChange={(e) => setTz(e.target.value)} aria-label="Time zone">
            {[tz, ...Intl.supportedValuesOf('timeZone').filter((z) => z !== tz)].map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}
          </select>
        </span>
      </div>
      {link.description && <p className="soft" style={{ fontSize: 14 }}>{link.description}</p>}
      {chosen && step !== 'done' && <div className="picked"><span className="soft">You picked</span><b>{when(chosen)}</b></div>}
    </section>
  )

  // Nothing open, or the calendar couldn't be read: the mark and a line of text instead of an empty grid.
  if (failed || (slots && !slots.length)) {
    return (
      <div className="card" style={{ width: '100%', maxWidth: 480 }}>
        <div className="state">
          <div className="icon" dangerouslySetInnerHTML={{ __html: mark.replace(/width="\d+" height="\d+"/, 'width="44" height="44"') }} />
          <h1 className="title" style={{ marginTop: 6 }}>{failed ? 'The calendar isn’t answering' : 'No times open right now'}</h1>
          <p className="soft">{failed ? 'Please try again in a minute.' : `${owner.name} has no free times for a ${link.title.toLowerCase()} in the next few weeks.`}</p>
        </div>
      </div>
    )
  }

  if (step === 'done' && booked) {
    const ics = icsFile(link.title, owner.name, booked)
    return (
      <div className="card" style={{ width: '100%', maxWidth: 520 }}>
        <div className="state">
          <div className="icon" dangerouslySetInnerHTML={{ __html: mark.replace(/width="\d+" height="\d+"/, 'width="44" height="44"') }} />
          <h1 className="title" style={{ marginTop: 6 }}>You’re booked</h1>
          <p className="soft">{link.title} with {owner.name}</p>
          <p style={{ fontWeight: 500 }}>{when(booked)}</p>
          <p className="soft" style={{ fontSize: 14, maxWidth: '38ch' }}>A calendar invite{booked.joinUrl ? ' with the meeting link' : ''} is on its way to your inbox.</p>
          <div className="done-actions">
            <a className="btn" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`} download={`${link.slug}.ics`}><Icon d="M8 3v4M16 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM12 12v5M9.5 14.5h5" />Add to calendar</a>
            <a className="btn ghost" href={googleLink(link.title, owner.name, booked)} target="_blank" rel="noreferrer"><img src="/brands/gcal.svg" alt="" width={18} height={18} />Google</a>
            <a className="btn ghost" href={outlookLink(link.title, owner.name, booked)} target="_blank" rel="noreferrer"><img src="/brands/outlook.svg" alt="" width={18} height={18} />Outlook</a>
          </div>
        </div>
      </div>
    )
  }

  const today = new Date().toISOString().slice(0, 10)
  const times = day ? byDay.get(day) ?? [] : []
  const timeButton = (s: Slot, label = 'Confirm') =>
    time === s.start && look.confirm === 'inline'
      ? <div className="split" key={s.start}><button type="button" className="time sel num">{timeOf(s.start, tz)}</button><button type="button" className="go" onClick={toForm}><span>{label}</span></button></div>
      : <button type="button" key={s.start} className={`time num ${time === s.start ? 'sel' : ''}`} onClick={() => setTime(s.start)}>{timeOf(s.start, tz)}</button>
  const groups = (list: Slot[]) => {
    const parts: [string, Slot[]][] = [['Morning', list.filter((s) => hourOf(s.start, tz) < 12)], ['Afternoon', list.filter((s) => { const h = hourOf(s.start, tz); return h >= 12 && h < 17 })], ['Evening', list.filter((s) => hourOf(s.start, tz) >= 17)]]
    return parts.filter(([, l]) => l.length).map(([name, l]) => <div className="group" key={name}><div>{name}</div><div className="list">{l.map((s) => timeButton(s))}</div></div>)
  }
  const continueButton = look.confirm === 'button' && <button className="btn" style={{ width: '100%', marginTop: 14 }} disabled={!chosen} onClick={toForm}>Continue</button>

  const form = (
    <section>
      <form className="form" onSubmit={book}>
        <h3 style={{ fontWeight: 500 }}>Your details</h3>
        <label className="field">Name<input name="name" required autoComplete="name" maxLength={120} /></label>
        <label className="field">Email<input name="email" type="email" required autoComplete="email" maxLength={200} /></label>
        {link.question && <label className="field">{link.question} <span className="faint">(optional)</span><textarea name="note" maxLength={1000} /></label>}
        {/* left empty by people; bots fill it in */}
        <label className="hp" aria-hidden>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
        {error && <p className="error">{error}</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" disabled={sending}>{sending ? 'Booking…' : 'Book it'}</button>
          <button type="button" className="btn ghost" onClick={() => setStep('pick')}>Back</button>
        </div>
      </form>
    </section>
  )

  if (look.layout === 'days') {
    const shown = days.slice(offset, offset + 3)
    return (
      <div className="card booker" data-layout="days" data-phone={look.phone} data-animation={look.animation}>
        {details}
        {step === 'form' ? form : (
          <section className="times">
            <div className="month"><header><span>{slots ? 'Next available' : 'Loading times…'}</span><div className="nav"><button aria-label="Earlier" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 3))}>‹</button><button aria-label="Later" disabled={offset + 3 >= days.length} onClick={() => setOffset(offset + 3)}>›</button></div></header></div>
            <div className="cols">{shown.map((d) => <div key={d}><div className="dh">{shortDay(d)}<b>{+d.slice(8)}</b></div><div className="list">{(byDay.get(d) ?? []).map((s) => timeButton(s, '✓'))}</div></div>)}</div>
            {continueButton}
          </section>
        )}
      </div>
    )
  }

  // Three panels: details, month (or a week strip on phones), times.
  const m = month ?? monthOf(today)
  const first = `${m}-01`
  const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7
  const inMonth = Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter((d) => monthOf(d) === m)
  const week = day ? Array.from({ length: 7 }, (_, i) => addDays(day, i - ((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7))) : []
  return (
    <div className="card booker" data-layout="panels" data-phone={look.phone} data-animation={look.animation}>
      {details}
      {step === 'form' ? <>{form}<section className="times soft" style={{ fontSize: 14 }}>{chosen && <><h3 style={{ color: 'var(--ink)' }}>{timeOf(chosen.start, tz)}</h3><p style={{ marginTop: 6 }}>{longDate(dayOf(chosen.start, tz))}</p></>}</section></> : <>
        <section>
          <div className="month">
            <header><span>{new Date(`${first}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</span>
              <div className="nav"><button aria-label="Previous month" disabled={!days.length || m <= monthOf(days[0]!)} onClick={() => setMonth(addMonths(m, -1))}>‹</button><button aria-label="Next month" disabled={!days.length || m >= monthOf(days.at(-1)!)} onClick={() => setMonth(addMonths(m, 1))}>›</button></div>
            </header>
            <div className="grid7">
              {DOW.map((d, i) => <div className="dow" key={i}>{d}</div>)}
              {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} />)}
              {inMonth.map((d) => { const open = byDay.has(d); return <button type="button" key={d} disabled={!open} className={`day num ${open ? 'open' : ''} ${day === d ? 'sel' : ''} ${d === today ? 'today' : ''}`} onClick={() => pick(d)}>{+d.slice(8)}</button> })}
            </div>
          </div>
          <div className="week">
            <header style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 500 }}><span>{day ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) : ''}</span>
              <div className="nav"><button aria-label="Previous week" disabled={!day || !days.some((d) => d < week[0]!)} onClick={() => { const p = [...days].reverse().find((d) => d < week[0]!); if (p) pick(p) }}>‹</button><button aria-label="Next week" disabled={!day || !days.some((d) => d > week[6]!)} onClick={() => { const n = days.find((d) => d > week[6]!); if (n) pick(n) }}>›</button></div>
            </header>
            <div className="strip">{week.map((d) => { const open = byDay.has(d); return <button type="button" key={d} disabled={!open} className={`wd num ${open ? 'open' : ''} ${day === d ? 'sel' : ''}`} onClick={() => pick(d)}>{shortDay(d).slice(0, 2)}<b>{+d.slice(8)}</b></button> })}</div>
          </div>
        </section>
        <section className="times">
          <h3>{day ? longDate(day) : slots ? '' : 'Loading times…'}</h3>
          <div key={day ?? 'none'}>{groups(times)}</div>
          {continueButton}
        </section>
      </>}
    </div>
  )
}

function Icon({ d }: { d: string }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
}

const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '')
function icsFile(title: string, owner: string, b: Booked) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//bookit//EN', 'BEGIN:VEVENT', `UID:${stamp(b.start)}-${Math.random().toString(36).slice(2)}@bookit`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(b.start)}`, `DTEND:${stamp(b.end)}`, `SUMMARY:${title} with ${owner}`, b.joinUrl ? `LOCATION:${b.joinUrl}` : '', b.joinUrl ? `URL:${b.joinUrl}` : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n')
}
const googleLink = (title: string, owner: string, b: Booked) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${title} with ${owner}`, dates: `${stamp(b.start)}/${stamp(b.end)}`, ...(b.joinUrl ? { location: b.joinUrl } : {}) })}`
const outlookLink = (title: string, owner: string, b: Booked) => `https://outlook.live.com/calendar/0/deeplink/compose?${new URLSearchParams({ subject: `${title} with ${owner}`, startdt: b.start, enddt: b.end, ...(b.joinUrl ? { location: b.joinUrl } : {}) })}`
