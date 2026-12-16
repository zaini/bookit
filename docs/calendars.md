# Connecting a calendar

bookit reads your busy times and creates bookings through your calendar's API. Each needs a one-time setup: an OAuth
client (free), then `npm run connect` to sign in and get a refresh token. Keys go in `.env.local` locally and in your
host's environment variables in production. Neither provider has been run against a real account yet: expect to fix
small things the first time.

## Google Calendar + Meet

1. In [Google Cloud Console](https://console.cloud.google.com), create a project (or pick one).
2. **APIs & Services → Library**: enable the **Google Calendar API**.
3. **OAuth consent screen**: choose Internal if the account is in your Google Workspace (no review needed), or External
   and add yourself as a test user.
4. **Credentials → Create credentials → OAuth client ID**, type **Web application**. Add
   `http://localhost:3999/callback` as an authorised redirect URI.
5. Put the client ID and secret in `.env.local`:
   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
6. Run `npm run connect -- google`, sign in **with the account whose calendar bookit should use** (for zedstreet, the
   @zedstreet.com account), and copy the `GOOGLE_REFRESH_TOKEN=...` line it prints into `.env.local`.
7. Set `calendar: 'google'` in `bookit.config.ts`, and `owner.email` to that account's address.

With an External consent screen in "testing", Google expires refresh tokens after 7 days: publish the app (it can stay
unverified for your own use) to keep it signed in.

## Outlook + Teams

1. In the [Azure portal](https://portal.azure.com), open **App registrations → New registration**.
2. Supported account types: **Personal Microsoft accounts only** for an Outlook.com address, or **Accounts in any
   organizational directory and personal Microsoft accounts** to allow both.
3. Redirect URI: platform **Web**, `http://localhost:3999/callback`.
4. **Certificates & secrets → New client secret**; copy its value.
5. **API permissions → Add → Microsoft Graph → Delegated**: `Calendars.ReadWrite` and `offline_access`.
6. In `.env.local`:
   ```
   MICROSOFT_CLIENT_ID=...        (the Application (client) ID)
   MICROSOFT_CLIENT_SECRET=...
   MICROSOFT_TENANT=consumers     (for a personal Outlook account; leave out for 'common')
   ```
7. Run `npm run connect -- microsoft`, sign in, and copy the `MICROSOFT_REFRESH_TOKEN=...` line into `.env.local`.
8. Set `calendar: 'microsoft'` in `bookit.config.ts`, and set the links' `location` to `'teams'`.

Teams links on personal Outlook accounts may not be created the same way as on Microsoft 365; if the invite comes back
without one, that's the first thing to check in `lib/calendar/microsoft.ts`.

## In production

Add the same variables in your host's environment settings (on Railway: the service's Variables tab), plus `ADMIN_PASSWORD`. The
client secret and refresh token are as sensitive as a password: never commit them.
