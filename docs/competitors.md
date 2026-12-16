# bookit: how the others look

A design review of booking pages, to decide what bookit's should look like. Screens were captured on
16 December 2026: Cal.com live, Tymeslot from its README, the rest from [Mobbin](https://mobbin.com). They are saved in
[`designs/`](designs/) for reference only and are not for reuse.

## What bookit is

A tiny booking app you deploy from a repo:

- **Config lives in the code.** Your agent sets the calendar provider (Google or Microsoft), the booking URLs and
  meeting types, your hours and the copy in one file. To change it, clone the repo, edit, deploy.
- **A booking page** where guests pick a time and leave their name and email. The event, with a Meet or Teams link,
  lands in your calendar and theirs.
- **A small admin page** behind a login and password, listing the bookings that came in.
- **Your look.** It starts from the zedstreet design with its own colour and a dithered clock or calendar mark. Anyone
  can restyle their copy.

## The screens

### Cal.com: three panels, quiet

![Cal.com booking page](designs/calcom.png)

The reference most others copy. On the left are who you're meeting, how long and where; the month in the middle;
times for the chosen day on the right. Available days are filled grey squares, today is solid black and the rest is
plain text, so you can see at a glance which days are open. Very little colour. The banner image and emoji on holidays
are decoration it could do without. On a phone it stacks into one column (details, then month, then times), shown in
[`calcom-mobile.png`](designs/calcom-mobile.png).

**Take:** the three-panel layout, filled squares for open days, the plain list of times. **Leave:** the banner and
emoji.

### Calendly: the same layout, louder

![Calendly booking page](designs/calendly.webp)

The same three parts in a card, with open days as blue circles and times as outlined blue buttons with a green dot.
The "Powered by Calendly" ribbon in the corner and a second panel showing your own calendar make it busy. Familiar
to everyone, which counts for something.

**Take:** the familiarity: guests know this layout without thinking. **Leave:** the ribbon, the blue everywhere.

### Clockwise and Zoom: several days at once

![Clockwise booking page](designs/clockwise.webp)
![Zoom Scheduler](designs/zoom.webp)

Instead of one day's times, both show three to five days side by side as columns of times, with a small month to the
left for jumping ahead. Clockwise marks the times it suggests with "BEST" and hides the rest behind "Show more times".
It's quicker for a guest who just wants the next free slot and can't be bothered to click through days.

**Take:** consider a "next few days" view, or a "soonest" shortcut. **Leave:** the extra labels.

### Maze and Lyssna: the chosen time stays visible

![Maze booking page](designs/maze.webp)
![Lyssna booking page](designs/lyssna.webp)

Maze keeps a small summary card ("February 12, 9:00 – 9:45 AM, Eastern Time") on the left once you pick a time, with
the confirm button beneath it. Lyssna splits the page in two, with the meeting description on a white half and the
picker on a tinted half: calm, with plenty of room for text.

**Take:** show the chosen time in words before confirming. A split page if the meeting needs explaining.

### Hotjar: confirm right next to the time

![Hotjar booking page](designs/hotjar.webp)

Picking a time turns it into a split button: the time, plus "Confirm" right beside it. No separate button to find,
and no extra step.

**Take:** this. It's the smallest booking interaction of the lot.

### Preply: grouped times, built for phones

![Preply booking dialog](designs/preply.webp)

A week strip instead of a month, and times grouped under "Morning" and "Afternoon". It fits in a phone-sized column
from the start, rather than being a desktop layout squeezed down.

**Take:** the week strip and grouped times for the phone layout.

### Tymeslot: four themes, one product

![Tymeslot Quill theme](designs/tymeslot-quill.webp)
![Tymeslot Paper theme](designs/tymeslot-paper.webp)

The open-source one ships four themes for different people, from a glassy one with a step bar and big photo
background (Quill) to a plain list of meeting types (Paper). The others are
[Rhythm](designs/tymeslot-rhythm.webp) and [Folio](designs/tymeslot-folio.webp). Quill shows how heavy a booking page
can get: a four-step progress bar, a photo background and a language switch before you've picked anything. Paper's
list of meeting types, each with length and location, is the clearest "pick a meeting" screen here.

**Take:** Paper's meeting-type list for the page that lists several booking links. **Leave:** step bars and
backgrounds.

## What they all do

- **The same three things:** who and what (name, title, length, video), when (a month or week), and what time (a
  list). Everyone puts them left to right on desktop and top to bottom on a phone.
- **Open days are marked;** closed ones are faded. The selected day is solid.
- **Time zone near the times,** usually a small dropdown.
- **Ask for little:** name and email, sometimes one question.

## Where they fall short

- **Branding of the tool, not the person:** ribbons, "Powered by", "Sign up now to create your own".
- **Colour on every element.** Blue buttons, blue circles, green dots: nothing stands out because everything does.
- **Decoration:** banners, emoji, photo backgrounds, progress bars for a two-step task.
- **Squeezed phone layouts.** Most are desktop layouts stacked into a column. Preply is the exception.

## Direction for bookit

Built from the zedstreet site's design: the same type, spacing, hairlines and restraint, with its own accent colour
and mark.

- **One meaningful effect.** Everything stays still and quiet except one detail. The candidate is the mark: a
  dithered clock or calendar in the same pixel style as the zedstreet horizon.
- **Layout:** Cal.com's three panels on desktop. On phones, a Preply-style week strip with times grouped by part of
  the day, not a squeezed month.
- **Colour only where it counts:** open days in a tint, the chosen day and time in the accent, everything else in ink
  and greys.
- **Booking:** Hotjar's confirm-beside-the-time, then name and email, then a confirmation that states the time in
  words, with an add-to-calendar link.
- **The page lists several booking links** (an intro call, a demo) in a Paper-style list, each going to its own URL
  set in the config.
- **No tool branding.** Not even "made with bookit" unless the owner adds it.
- **Admin page:** the same style. A login, then a plain table of upcoming and past bookings: who, when, which link,
  their note.

## Appendix: the products behind the screens

| | Kind | Price (third-party guides, check before quoting) | Calendars and video |
|---|---|---|---|
| Calendly | Hosted | Free for 1 event type; Standard about $10–12 per seat a month | Google, Outlook, iCloud; Meet, Teams, Zoom |
| Cal.com | Hosted; new releases proprietary since April 2026 | Free individual plan | Google, Outlook, Apple; many video tools |
| Cal.diy | Open source (MIT), Cal.com's community fork | Free; README says "personal, non-production use" | As Cal.com, Outlook in beta |
| Tymeslot | Open source (AGPL-3.0), one Elixir container + Postgres | Free self-hosted; cloud Pro €9 a month | Google, Outlook, iCloud, CalDAV; Meet, Teams, Zoom |
| SavvyCal | Hosted | About $10–12 per user a month | Google, Outlook, iCloud |
| zcal | Hosted | Free; Pro about $7 per user a month | Google, Outlook |
| Google appointment schedules | In Google Calendar | One page free on personal accounts and Business Starter | Google; Meet |
| Microsoft Bookings | In Microsoft 365 | With business plans only | Outlook; Teams |

Each of these stores its settings in a dashboard or database. None keeps them in code for an agent to edit, which is
bookit's whole idea.

## Sources

- Screens on Mobbin: [Calendly](https://mobbin.com/screens/57876292-340c-408a-9563-fe0ab9f5dcbd), [Clockwise](https://mobbin.com/screens/a4759d6c-3c26-4d04-9f45-abd41964199f), [Zoom](https://mobbin.com/screens/c77a8c31-632c-4e30-8450-16dfc49b876e), [Maze](https://mobbin.com/screens/9ae69786-cec8-402d-8b4b-661a833322ab), [Lyssna](https://mobbin.com/screens/6c403b8a-3b2d-47f7-b0fa-b4e132e31b7c), [Hotjar](https://mobbin.com/screens/3ba92586-773a-400a-a6d2-090d378cc961), [Preply](https://mobbin.com/screens/594bdecb-90a8-4e8d-9952-7d9cf4cd5fac)
- Cal.com live page: [cal.com/peer/15](https://cal.com/peer/15)
- [Tymeslot on GitHub](https://github.com/Tymeslot/tymeslot) (theme previews), [Cal.diy on GitHub](https://github.com/calcom/cal.diy)
- Pricing: [Zoho on Calendly](https://www.zoho.com/bookings/explore/calendly-pricing-plans.html), [Jotform on Calendly](https://www.jotform.com/blog/calendly-pricing/), [zeeg on SavvyCal](https://zeeg.me/en/blog/post/savvycal-pricing), [Carly on zcal](https://www.usecarly.com/blog/zcal-alternatives/), [Koalendar on Microsoft Bookings](https://koalendar.com/blog/microsoft-bookings-pricing), [Google appointment schedules](https://support.google.com/calendar/answer/16287038), [Cal.com pricing](https://cal.com/pricing)
