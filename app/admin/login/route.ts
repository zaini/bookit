import { COOKIE, passwordMatches, sessionValue } from '@/lib/session.ts'
import { allow, ipOf, record, under } from '@/lib/guard.ts'

/** POST /admin/login (form) → sets the admin cookie and goes back to /admin. */
export async function POST(req: Request) {
  const back = (q = '') => new Response(null, { status: 303, headers: { location: `/admin${q}` } })
  if (!allow(`login:${ipOf(req)}`, 8, 10 * 60_000)) return back('?error=slow')
  if (!under('login:all-failures', 40, 10 * 60_000)) return back('?error=slow')
  const form = await req.formData()
  if (!passwordMatches(String(form.get('password') ?? ''))) {
    // Wrong guesses also count against one limit for the whole site, so guessing from many IPs stays slow.
    record('login:all-failures')
    return back('?error=wrong')
  }
  const res = back()
  res.headers.append('set-cookie', `${COOKIE}=${sessionValue()}; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`)
  return res
}
