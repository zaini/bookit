import config from '@/bookit.config.ts'
import { preview } from '@/lib/og.tsx'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = config.site.title

export default function Image() {
  return preview(config.site.title, config.links.map((l) => l.title).join(' · '))
}
