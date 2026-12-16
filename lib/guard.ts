/**
 * A small in-memory rate limit: `max` hits per `windowMs` for each key (an IP address). On serverless hosting each
 * instance keeps its own count, so this slows abuse down rather than stopping it outright; the calendar check before
 * every booking is what keeps double bookings out.
 */
const hits: Map<string, number[]> = ((globalThis as { __bookitHits?: Map<string, number[]> }).__bookitHits ??= new Map())

export function allow(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= max) { hits.set(key, recent); return false }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  return true
}

/** Counts a hit for `key` without checking a limit (e.g. a failed sign-in). */
export function record(key: string, windowMs: number) { const now = Date.now(); hits.set(key, [...(hits.get(key) ?? []).filter((t) => now - t < windowMs), now]) }
/** Whether `key` has had fewer than `max` hits in the last `windowMs`, without counting this check. */
export function under(key: string, max: number, windowMs: number) { const now = Date.now(); return (hits.get(key) ?? []).filter((t) => now - t < windowMs).length < max }

/**
 * The visitor's IP. On Vercel (process.env.VERCEL is set) the platform's own x-real-ip header is used: Vercel sets it,
 * so visitors can't spoof it. Elsewhere the last X-Forwarded-For hop is used, the one added by the nearest proxy.
 * Behind more than one proxy, change this to count the right number of hops from the end.
 */
export function ipOf(req: Request) {
  const h = req.headers
  if (process.env.VERCEL) return h.get('x-real-ip') || h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  return h.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local'
}
