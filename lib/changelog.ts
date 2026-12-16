/**
 * What bookit can do, and what changed when. Shown at /changelog. Add a release at the top of `releases` when you
 * ship something, and keep `features` describing the app as it is now.
 */

export const features: { group: string; items: string[] }[] = [
  {
    group: 'Booking page',
    items: [
      'Several booking links, each with its own URL, length, place and description',
      'Three panels on desktop (details, month, times), or the next few days side by side',
      'Phones get a stacked month or a week strip',
      'Open days filled in, times grouped into morning, afternoon and evening',
      'Confirm right beside the chosen time, with a short animation; or pick, then Continue',
      'The chosen time shown in words before booking',
      'The guest’s time zone detected, with a switcher',
      'Name, email and one optional question',
      'A confirmation with Add to calendar (.ics, Google, Outlook)',
    ],
  },
  {
    group: 'Availability',
    items: [
      'Weekly hours in your own time zone, with breaks',
      'Days off and one-off changes by date',
      'Buffers before and after meetings',
      'Minimum notice and how far ahead people can book, for all links or one',
      'Busy times read from your calendar; the time is checked again right before booking',
    ],
  },
  {
    group: 'Calendars',
    items: [
      'Google Calendar, with Meet links created automatically',
      'Outlook / Microsoft 365, with Teams links',
      'A demo calendar to try everything without any keys',
      'The calendar’s own invite is the confirmation email: no email service to run',
      'npm run connect signs you in once and prints the keys to add',
    ],
  },
  {
    group: 'Admin',
    items: [
      'One password, from an environment variable (16 characters or more)',
      'Next up: when, who, their note, and Join, Open in calendar and Email buttons',
      'A week calendar with your open hours, bookings as blocks and a line for now',
      'Every booking opens its event in Google Calendar or Outlook',
      'Upcoming and past bookings, read straight from your calendar: no database',
    ],
  },
  {
    group: 'Look',
    items: [
      'Accent colour, mark, layouts, confirm style and animation, all set in bookit.config.ts',
      'Light, dark, or the visitor’s own setting',
      'A dithered mark (calendar, clock, hourglass or sun) in the page, the tab and link previews',
      'A link preview image for the links page and every booking link',
      'Quick, small motion as things load and scroll into view, off for reduced motion',
    ],
  },
  {
    group: 'Safety and hosting',
    items: [
      'Rate limits on bookings and sign-ins, and a hidden spam-trap field',
      'The guest’s note never goes into the invite, so nobody can send their own text from your address',
      'Runs on any Node host (Railway, Render, Fly, a server) or in Docker',
      'All settings in one file for you or your agent to edit; MIT licence',
    ],
  },
]

export const releases: { version: string; date: string; title: string; changes: string[] }[] = [
  {
    version: '0.1.0',
    date: '2026-12-16',
    title: 'First version',
    changes: [
      'Booking page, links page and confirmation, configured from bookit.config.ts',
      'Google (Meet), Microsoft (Teams) and demo calendars',
      'Admin page with a next-up card, week calendar, booking list and links to each event',
      'Dithered mark and link preview images; light and dark',
      'Quick load and scroll animations',
      'Rate limits, a spam trap, and guest text kept out of invites',
      'Runs on any Node host or in Docker; this changelog',
      'Notify extra addresses about every booking (config notify or NOTIFY_EMAILS) with their own copy of the event, never on the guest’s invite',
      'Live at book.zedstreet.com on Railway, connected to a real Google Calendar; public on GitHub with a README, logo and screenshots',
    ],
  },
]
