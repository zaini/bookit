<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg" />
    <img src="docs/assets/logo.svg" alt="bookit" width="240" />
  </picture>
</p>

<p align="center"><b>A tiny booking page you configure in code.</b><br />
Google or Outlook calendar · Meet or Teams links · no database · no dashboard</p>

<p align="center"><a href="https://book.zedstreet.com">Live example</a> · <a href="#try-it">Try it</a> · <a href="#make-it-yours">Make it yours</a> · <a href="#deploy">Deploy</a></p>

<p align="center"><img src="docs/assets/booking.png" alt="The booking page: details, a month with open days filled in, and times with Confirm beside the chosen one" width="820" /></p>

Guests pick a time and leave their name and email. The meeting lands in your Google or Outlook calendar with a Meet
or Teams link, and a password-protected admin page shows what's booked.

Everything about your page lives in one file, [`bookit.config.ts`](bookit.config.ts): who you are, your hours, your
booking links, your calendar and your look. To change anything, edit that file, or ask your agent to, and deploy.

## What it looks like

<table>
  <tr>
    <td width="62%"><img src="docs/assets/confirmed.png" alt="The confirmation, with Add to calendar buttons" /></td>
    <td><img src="docs/assets/phone.png" alt="The booking page on a phone" /></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/assets/admin.png" alt="The admin page: next up, counts, and a week calendar of bookings" /></td>
  </tr>
  <tr>
    <td width="62%"><img src="docs/assets/dark-days.png" alt="Dark mode with the next-few-days layout, in plum" /></td>
    <td><img src="docs/assets/preview.png" alt="A link preview image" /><br /><sub>Every link gets its own preview image.</sub></td>
  </tr>
</table>

The same page in dark mode with the "next few days" layout and a different accent and mark is one change in the config.

## Try it

```bash
git clone https://github.com/zaini/bookit && cd bookit
npm install
npm run dev
```

Open <http://localhost:3000>. The calendar starts as `'demo'`: made-up busy times, and bookings kept in memory until
the server restarts. No keys needed.

For the admin page, put `ADMIN_PASSWORD=` with a random password of at least 16 characters (`openssl rand -base64 24`)
in `.env.local` and open <http://localhost:3000/admin>.

## Make it yours

Edit `bookit.config.ts`. Every setting is described in [`lib/types.ts`](lib/types.ts).

```ts
look: {
  accent: '#165c3f',   // any colour; tints are worked out from it
  mark: 'calendar',    // 'calendar' | 'clock' | 'hourglass' | 'sun', drawn in dither
  layout: 'panels',    // or 'days': the next few days side by side
  phone: 'month',      // or 'week': a week strip
  confirm: 'inline',   // Confirm beside the time, or 'button'
  animation: 'slide',  // or 'fade' | 'none'
  theme: 'light',      // or 'dark' | 'system'
},
```

- **`owner`**: your name, a line under it, your calendar's email, and the time zone your hours are written in.
- **`hours`** and **`overrides`**: weekly hours with breaks, plus days off or one-off changes by date.
- **`rules`**: buffers between meetings, minimum notice, how far ahead people can book. Any link can override them.
- **`notify`**: extra addresses told about every booking, like a personal inbox. They get their own copy of the event,
  so they never appear on the guest's invite. Put private ones in `NOTIFY_EMAILS` instead of the config.
- **`links`**: each booking link's URL, title, length, place (Meet, Teams, phone or your own words) and one optional
  question.

Want more than the settings? Styles are plain CSS in [`app/globals.css`](app/globals.css), and the booking page is one
component, [`components/Booker.tsx`](components/Booker.tsx). Agents: start with [`AGENTS.md`](AGENTS.md).

## Connect a calendar

Set `calendar` to `'google'` or `'microsoft'` in the config, create a free OAuth client, then sign in once:

```bash
npm run connect -- google      # or: microsoft
```

It prints the refresh token to add to your environment. Step by step: [`docs/calendars.md`](docs/calendars.md).

## Deploy

bookit is a plain Next.js app, so anywhere that runs Node works. Set the environment variables (`ADMIN_PASSWORD` and
the calendar keys from [`.env.example`](.env.example)) and point a domain such as `book.example.com` at it.

- **Railway, Render and similar:** connect the repo. They run `npm run build`, then `npm start`, which listens on
  `PORT`.
- **Containers:** use the [`Dockerfile`](Dockerfile).
- **Serverless hosts** work too. Rate limits are counted in memory, so a single long-running server counts them best.

If your host puts the visitor's IP in its own header, set `IP_HEADER` (see `.env.example`). To run several pages,
deploy a copy per page, each with its own config.

## How it works

- `/` lists your booking links, `/<slug>` is a booking page, `/admin` shows bookings, `/changelog` lists every feature.
- `/api/slots` reads your busy times and works out the open slots ([`lib/slots.ts`](lib/slots.ts), with tests).
  `/api/book` checks the time is still free, then creates the event and invites the guest.
- Bookings are stored on the calendar events themselves, so there's no database. Delete an event and it's gone from
  the admin page too.
- The calendar's own invite is the confirmation email, so there's no email service to run.
- Rate limits and a hidden spam-trap field slow bots down. The guest's note never goes into the invite, so nobody can
  use your page to send their own text from your address.

```bash
npm test            # time zones and slots
npm run typecheck
```

## Licence

MIT
