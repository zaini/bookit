import type { Config } from './lib/types.ts'

/**
 * Everything about this booking page lives here. Change it, commit, deploy.
 * Secrets (calendar keys, the admin password) go in environment variables instead: see .env.example.
 */
const config: Config = {
  owner: {
    name: 'Zaini',
    tagline: 'zedstreet',
    email: 'hello@zedstreet.com',
    timeZone: 'Asia/Dubai',
  },
  site: {
    title: 'Book a time with zedstreet',
    url: 'https://book.zedstreet.com',
  },
  calendar: 'google',
  // Also told about every booking. More addresses can go in NOTIFY_EMAILS, kept out of this public file.
  notify: [],
  look: {
    accent: '#165c3f',
    mark: 'calendar',
    layout: 'panels',
    phone: 'month',
    confirm: 'inline',
    animation: 'slide',
    theme: 'light',
  },
  hours: {
    mon: [['10:00', '13:00'], ['14:00', '18:00']],
    tue: [['10:00', '13:00'], ['14:00', '18:00']],
    wed: [['10:00', '13:00'], ['14:00', '18:00']],
    thu: [['10:00', '13:00'], ['14:00', '17:00']],
  },
  overrides: {
    '2026-12-25': [],
    '2027-01-01': [],
  },
  rules: {
    bufferBefore: 0,
    bufferAfter: 10,
    minNoticeHours: 4,
    maxDaysAhead: 30,
  },
  links: [
    {
      slug: 'intro',
      title: 'Intro call',
      description: 'A first conversation about how your firm works and what you need.',
      minutes: 30,
      location: 'meet',
      question: 'What would you like to talk about?',
    },
    {
      slug: 'demo',
      title: 'Product demo',
      description: 'See an app we built, and what yours could look like.',
      minutes: 45,
      location: 'meet',
      rules: { minNoticeHours: 24 },
    },
  ],
}

export default config
