import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * The admin sign-in: one password, from the ADMIN_PASSWORD environment variable. Signing in sets a cookie holding
 * an HMAC of a fixed message, keyed by the password, so changing the password signs everyone out.
 */
export const COOKIE = 'bookit_admin'
/**
 * The admin password, if it's long enough to use. Sign-in attempts are rate-limited per IP and slowed down overall, but
 * on serverless hosting those counts aren't shared between instances, so the real protection is length: under 16
 * characters the admin page stays off. Use a random one, e.g. `openssl rand -base64 24`.
 */
export const MIN_LENGTH = 16
export const password = () => { const p = process.env.ADMIN_PASSWORD || ''; return p.length >= MIN_LENGTH ? p : '' }
export const passwordTooShort = () => { const p = process.env.ADMIN_PASSWORD || ''; return p.length > 0 && p.length < MIN_LENGTH }

const sign = (pw: string) => createHmac('sha256', pw).update('bookit-admin-v1').digest('hex')
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }

export const passwordMatches = (attempt: string) => !!password() && same(sign(attempt), sign(password()))
export const sessionValue = () => sign(password())
export const signedIn = (cookie: string | undefined) => !!password() && !!cookie && same(cookie, sign(password()))
