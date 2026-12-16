# bookit

A tiny booking page you deploy from a repo. Guests pick a time and leave their name and email; the meeting lands in
your Google or Outlook calendar with a Meet or Teams link; a password-protected admin page lists the bookings.

Everything about your page lives in one file, [`bookit.config.ts`](bookit.config.ts): who you are, your hours, your
booking links, your calendar and your look. To change anything, edit that file (or ask your agent to) and deploy.
There is no settings screen and no database.

## Try it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Out of the box the calendar is set to `'demo'`: made-up busy times, and bookings kept in
memory until the server restarts. No keys needed.

For the admin page, create `.env.local` with `ADMIN_PASSWORD=` and a random password of at least 16 characters (`openssl rand -base64 24`) and open <http://localhost:3000/admin>.

## Make it yours

Edit `bookit.config.ts`. Every setting is described in [`lib/types.ts`](lib/types.ts). The main ones:

- **`owner`**: your name, a line under it, your calendar's email, and the time zone your hours are written in.
- **`hours`** and **`overrides`**: weekly hours, plus days off or one-off changes by date.
- **`rules`**: buffers between meetings, minimum notice, how far ahead people can book. Any link can override them.
- **`links`**: each booking link: its URL, title, length, where it happens (Meet, Teams, phone or anything you write),
  and one optional question.
- **`look`**: accent colour, the dithered mark (calendar, clock, hourglass or sun), desktop layout (three panels or the
  next few days), phone layout (stacked month or week strip), how a time is confirmed, the confirm animation, and
  light, dark or the visitor's setting.

Want to go further than the settings? The styles are plain CSS in [`app/globals.css`](app/globals.css) and the
booking page is one component, [`components/Booker.tsx`](components/Booker.tsx).

## Connect a calendar

Set `calendar` in the config to `'google'` or `'microsoft'` and add the keys from [`.env.example`](.env.example) to
your environment.

- **Google** (Calendar + Meet): a Google Cloud OAuth client and a refresh token for your account with the Calendar
  scope.
- **Microsoft** (Outlook + Teams): an app registration in the Azure portal (allow personal accounts for an Outlook.com
  address) and a refresh token with `Calendars.ReadWrite` and `offline_access`.

Both are written but haven't been run against a real account yet; a step-by-step setup guide comes next.

## Deploy

bookit is a plain Next.js app: anywhere that runs Node works. Set the environment variables (`ADMIN_PASSWORD` and the
calendar keys) and point your domain, like `book.example.com`, at it.

- **Railway, Render and similar:** connect the repo. They build with `npm run build` and run `npm start`, which listens
  on `PORT`.
- **Anywhere with containers:** use the [`Dockerfile`](Dockerfile).
- **Vercel and other serverless hosts** work too. Rate limits are counted in memory, so on serverless each instance
  counts on its own; a single long-running server (like Railway) counts them all together.

If your host puts the visitor's IP in its own header, set `IP_HEADER` to it (see `.env.example`) so rate limits see
real addresses. One repo can run several pages: deploy a copy per page, each with its own config.

## How it works

- `/` lists your booking links; `/<slug>` is a booking page; `/admin` lists bookings.
- `/api/slots` reads your busy times from the calendar and works out the open slots ([`lib/slots.ts`](lib/slots.ts));
  `/api/book` checks the time is still free, then creates the event and invites the guest.
- Bookings are stored on the calendar events themselves (tagged as bookit's), and the admin page reads them back.
  Delete an event and it's gone from the list too.
- The calendar's own invite is the confirmation email; there's no email service to set up.
- A rate limit and a hidden spam-trap field slow down bots. The guest's note is never put in the invite, so nobody can
  use your page to send their own text from your address.

## Tests

```bash
npm test        # time zones and slots
npm run typecheck
```

## Licence

MIT
