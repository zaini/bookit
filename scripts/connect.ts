/**
 * Gets the refresh token bookit needs, by signing in to your calendar once in the browser.
 *
 *   npm run connect -- google      (needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local)
 *   npm run connect -- microsoft   (needs MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET in .env.local)
 *
 * It starts a small server on http://localhost:3999, opens the provider's sign-in page, catches the code it sends
 * back, swaps it for a refresh token and prints the line to add to .env.local (and to your host's settings).
 * Add http://localhost:3999/callback as an allowed redirect URI in the OAuth client first.
 */
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { execFile } from 'node:child_process'

const provider = process.argv[2]
if (provider !== 'google' && provider !== 'microsoft') {
  console.error('Usage: npm run connect -- google | microsoft')
  process.exit(1)
}

// Read .env.local without a dependency.
try {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]!]) process.env[m[1]!] = m[2]!.replace(/^["']|["']$/g, '')
  }
} catch { /* no .env.local: rely on the environment */ }

const need = (k: string) => process.env[k] || (console.error(`Missing ${k} in .env.local`), process.exit(1))
const REDIRECT = 'http://localhost:3999/callback'
const state = crypto.randomUUID()

const p = provider === 'google'
  ? {
      id: need('GOOGLE_CLIENT_ID'), secret: need('GOOGLE_CLIENT_SECRET'), env: 'GOOGLE_REFRESH_TOKEN',
      auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token',
      scope: 'https://www.googleapis.com/auth/calendar', extra: { access_type: 'offline', prompt: 'consent' } as Record<string, string>,
    }
  : {
      id: need('MICROSOFT_CLIENT_ID'), secret: need('MICROSOFT_CLIENT_SECRET'), env: 'MICROSOFT_REFRESH_TOKEN',
      auth: `https://login.microsoftonline.com/${process.env.MICROSOFT_TENANT ?? 'common'}/oauth2/v2.0/authorize`,
      token: `https://login.microsoftonline.com/${process.env.MICROSOFT_TENANT ?? 'common'}/oauth2/v2.0/token`,
      scope: 'offline_access Calendars.ReadWrite', extra: { prompt: 'select_account' } as Record<string, string>,
    }

const url = `${p.auth}?${new URLSearchParams({ client_id: p.id, redirect_uri: REDIRECT, response_type: 'code', scope: p.scope, state, ...p.extra })}`

const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? '/', REDIRECT)
  if (u.pathname !== '/callback') { res.writeHead(404).end(); return }
  const code = u.searchParams.get('code')
  if (u.searchParams.get('state') !== state || !code) {
    res.writeHead(400, { 'content-type': 'text/plain' }).end(`Sign-in didn't finish: ${u.searchParams.get('error_description') ?? u.searchParams.get('error') ?? 'no code'}`)
    return
  }
  const r = await fetch(p.token, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: p.id, client_secret: p.secret, code, redirect_uri: REDIRECT, grant_type: 'authorization_code', scope: p.scope }),
  })
  const j = (await r.json()) as { refresh_token?: string; error_description?: string }
  if (!j.refresh_token) {
    res.writeHead(500, { 'content-type': 'text/plain' }).end('No refresh token came back. See the terminal.')
    console.error('No refresh token:', j.error_description ?? j)
  } else {
    res.writeHead(200, { 'content-type': 'text/plain' }).end('Connected. You can close this tab and go back to the terminal.')
    console.log(`\nConnected. Add this to .env.local and to your host's environment variables:\n\n${p.env}=${j.refresh_token}\n`)
  }
  server.close()
})

server.listen(3999, () => {
  console.log(`Opening the ${provider} sign-in page. If it doesn't open, visit:\n${url}\n`)
  execFile(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [url], () => {})
})
