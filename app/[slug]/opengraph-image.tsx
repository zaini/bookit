import config from '@/bookit.config.ts'
import { preview } from '@/lib/og.tsx'
import { findLink, where } from '@/lib/site.ts'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Book a time'

export function generateStaticParams() {
  return config.links.map((l) => ({ slug: l.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const link = findLink((await params).slug)
  if (!link) return preview(config.site.title, '')
  return preview(link.title, `${link.minutes} minutes · ${where(link)}`)
}
