import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * The admin sign-in: one password, from the ADMIN_PASSWORD environment variable. Signing in sets a cookie holding
 * an HMAC of a fixed message, keyed by the password, so changing the password signs everyone out.
 */
export const COOKIE = 'bookit_admin'
export const password = () => process.env.ADMIN_PASSWORD || ''

const sign = (pw: string) => createHmac('sha256', pw).update('bookit-admin-v1').digest('hex')
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }

export const passwordMatches = (attempt: string) => !!password() && same(sign(attempt), sign(password()))
export const sessionValue = () => sign(password())
export const signedIn = (cookie: string | undefined) => !!password() && !!cookie && same(cookie, sign(password()))
