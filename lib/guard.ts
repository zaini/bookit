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
 * The visitor's IP, for rate limits. Hosts put it in different headers, so it's a setting:
 *   IP_HEADER=x-real-ip   (or whichever header your host sets itself and visitors can't send: Vercel uses x-real-ip,
 *                          Cloudflare cf-connecting-ip, Fly fly-client-ip)
 * Without it, the last X-Forwarded-For hop is used: the one added by the proxy in front of the app (Railway, Render,
 * most load balancers). Behind more than one proxy, set IP_HEADER instead.
 */
export function ipOf(req: Request) {
  const h = req.headers
  const named = process.env.IP_HEADER
  if (named) return h.get(named)?.split(',')[0]?.trim() || 'unknown'
  return h.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local'
}
