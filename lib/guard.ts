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

/**
 * The visitor's IP, as the hosting platform reports it. Vercel sets x-real-ip and x-vercel-forwarded-for itself, so a
 * visitor can't spoof them; elsewhere the last X-Forwarded-For hop (added by the nearest proxy) is used, never the first.
 */
export function ipOf(req: Request) {
  const h = req.headers
  return h.get('x-real-ip') || h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || h.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local'
}
