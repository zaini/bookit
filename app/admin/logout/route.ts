import { COOKIE } from '@/lib/session.ts'

/** POST /admin/logout → clears the admin cookie. */
export function POST() {
  return new Response(null, { status: 303, headers: { location: '/admin', 'set-cookie': `${COOKIE}=; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=0` } })
}
