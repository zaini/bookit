import { test } from 'node:test'
import assert from 'node:assert/strict'
import { instant, dateKey, offset } from './time.ts'
import { slotsFor, isBookable } from './slots.ts'
import type { Config } from './types.ts'

const base: Config = {
  owner: { name: 'T', email: 't@example.com', timeZone: 'Asia/Dubai' },
  site: { title: 't', url: 'http://localhost' },
  calendar: 'demo',
  look: { accent: '#165c3f', mark: 'calendar', layout: 'panels', phone: 'month', confirm: 'inline', animation: 'slide', theme: 'light' },
  hours: { mon: [['10:00', '12:00']] },
  rules: { bufferBefore: 0, bufferAfter: 0, minNoticeHours: 0, maxDaysAhead: 7 },
  links: [{ slug: 'intro', title: 'Intro', minutes: 30, location: 'meet' }],
}
const link = base.links[0]!
// Sunday 20 Dec 2026, 09:00 in Dubai
const now = instant('2026-12-20', '09:00', 'Asia/Dubai')

test('wall time in a zone becomes the right instant', () => {
  assert.equal(instant('2026-12-21', '10:00', 'Asia/Dubai').toISOString(), '2026-12-21T06:00:00.000Z')
  assert.equal(offset(new Date('2026-07-01T12:00:00Z'), 'Europe/London'), 60)
  assert.equal(instant('2026-03-29', '02:30', 'Europe/London').toISOString(), '2026-03-29T01:30:00.000Z')
  assert.equal(dateKey(new Date('2026-12-20T21:00:00Z'), 'Asia/Dubai'), '2026-12-21')
})

test('offers each step inside the hours, on open days only', () => {
  const s = slotsFor(base, link, [], now)
  assert.deepEqual(s.slice(0, 4).map((x) => x.start), ['2026-12-21T06:00:00.000Z', '2026-12-21T06:30:00.000Z', '2026-12-21T07:00:00.000Z', '2026-12-21T07:30:00.000Z'])
  assert.equal(s.length, 4) // one Monday in the next 7 days
})

test('skips busy time, with buffers', () => {
  const busy = [{ start: new Date('2026-12-21T07:00:00Z'), end: new Date('2026-12-21T07:30:00Z') }]
  assert.deepEqual(slotsFor(base, link, busy, now).map((x) => x.start.slice(11, 16)), ['06:00', '06:30', '07:30'])
  const buffered = { ...base, rules: { ...base.rules, bufferAfter: 15 } }
  assert.deepEqual(slotsFor(buffered, link, busy, now).map((x) => x.start.slice(11, 16)), ['06:00', '07:30'])
})

test('minimum notice, overrides and the booking window', () => {
  const late = instant('2026-12-21', '10:20', 'Asia/Dubai')
  const withNotice = { ...base, rules: { ...base.rules, minNoticeHours: 1 } }
  assert.deepEqual(slotsFor(withNotice, link, [], late).filter((x) => x.start.startsWith('2026-12-21')).map((x) => x.start.slice(11, 16)), ['07:30'])
  const closed = { ...base, overrides: { '2026-12-21': [] } }
  assert.equal(slotsFor(closed, link, [], now).length, 0)
  assert.equal(isBookable(base, link, [], '2026-12-21T06:30:00.000Z', now), true)
  assert.equal(isBookable(base, link, [], '2026-12-21T06:15:00.000Z', now), false)
})
