/** The shape of bookit.config.ts. Every setting an owner can change lives here, with what it does. */

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
/** A span of the day in the owner's time zone, 24-hour clock: ['10:00', '13:00']. */
export type Span = [start: string, end: string]

export type Look = {
  /** Any hex colour. Tints for open days and hover are worked out from it. */
  accent: string
  /** The dithered mark beside your name, in the tab and on link previews. */
  mark: 'calendar' | 'clock' | 'hourglass' | 'sun'
  /** Desktop: details, month and times side by side; or the next few days as columns of times. */
  layout: 'panels' | 'days'
  /** Phones: the month above the times; or a strip of one week. */
  phone: 'month' | 'week'
  /** Pick a time and confirm right beside it; or pick, then press a Continue button. */
  confirm: 'inline' | 'button'
  /** How the Confirm button appears when confirm is 'inline'. */
  animation: 'slide' | 'fade' | 'none'
  /** 'system' follows the visitor's light or dark setting. */
  theme: 'light' | 'dark' | 'system'
}

export type Link = {
  /** The URL: /intro. Letters, numbers and dashes. */
  slug: string
  title: string
  /** One or two sentences under the title. */
  description?: string
  minutes: number
  /** Where the meeting happens. 'meet' and 'teams' create the video link automatically. */
  location: 'meet' | 'teams' | 'phone' | { label: string }
  /** Overrides the site-wide booking rules for this link only. */
  rules?: Partial<Rules>
  /** One optional free-text question on the booking form. */
  question?: string
}

export type Rules = {
  /** Minutes kept free before and after every meeting. */
  bufferBefore: number
  bufferAfter: number
  /** No bookings sooner than this many hours from now. */
  minNoticeHours: number
  /** No bookings further ahead than this many days. */
  maxDaysAhead: number
  /** Start times are offered every this many minutes (defaults to the meeting length). */
  step?: number
}

export type Config = {
  owner: {
    name: string
    /** A line under the name, like your role or company. */
    tagline?: string
    /** Your calendar's address. Invites are sent from it. */
    email: string
    /** IANA time zone your hours are written in: 'Asia/Dubai'. */
    timeZone: string
  }
  site: {
    /** Shown in the tab and on the links page. */
    title: string
    /** Where this copy is deployed, for link previews: 'https://book.zedstreet.com'. */
    url: string
  }
  /**
   * Which calendar bookit reads free time from and writes bookings into.
   * 'demo' makes up busy times and keeps bookings in memory: for trying bookit without any keys.
   */
  calendar: 'demo' | 'google' | 'microsoft'
  /**
   * Extra addresses told about each booking (a personal inbox, a colleague). They get their own copy of the event, so
   * they never appear on the guest's invite; the copy shows as free and stays off the admin page. Addresses in the
   * NOTIFY_EMAILS environment variable (comma-separated) are added too, which keeps them out of a public repo.
   */
  notify?: string[]
  look: Look
  /** Weekly hours, in owner.timeZone. Leave a day out to close it. */
  hours: Partial<Record<Weekday, Span[]>>
  /** One-off changes by date (YYYY-MM-DD): [] closes the day, spans replace its hours. */
  overrides?: Record<string, Span[]>
  rules: Rules
  links: Link[]
}
