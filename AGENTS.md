<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## bookit

You are probably here to change someone's booking page. Almost every change is an edit to `bookit.config.ts`; every
setting is documented in `lib/types.ts`. Keep secrets out of the config: they go in environment variables (`.env.example`).

- Hours, days off, buffers, notice, how far ahead: `hours`, `overrides`, `rules` (per-link overrides in `links[].rules`).
- New booking link: add an entry to `links` with a unique `slug`.
- Look: `look` (accent, mark, layout, phone, confirm, animation, theme). Deeper restyling: `app/globals.css`.
- Calendar: `calendar: 'demo' | 'google' | 'microsoft'`; providers live in `lib/calendar/`. To add one, implement the
  `Calendar` interface in `lib/calendar/index.ts` and list it there.

After a change, run `npm test` and `npm run typecheck`, then open the page with `npm run dev`.
Slot times are computed in `lib/slots.ts` with the time-zone helpers in `lib/time.ts`; change them only with a test.

When you ship a change, add it to the top release in `lib/changelog.ts` (or start a new one) and keep its feature list
true: it is shown at /changelog.
