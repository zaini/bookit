import config from '../bookit.config.ts'
import type { Link } from './types.ts'
import { markSvg } from './dither.ts'

/** Helpers the pages share. The SVGs are generated here from the config, never from visitor input. */
export const findLink = (slug: string) => config.links.find((l) => l.slug === slug)

export function where(link: Link) {
  if (link.location === 'meet') return 'Google Meet'
  if (link.location === 'teams') return 'Microsoft Teams'
  if (link.location === 'phone') return 'Phone call'
  return link.location.label
}

export const mark = (size = 20) => markSvg(config.look.mark, config.look.accent, size)
