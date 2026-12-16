import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import config from '@/bookit.config.ts'
import { Booker } from '@/components/Booker.tsx'
import { findLink, horizon, mark, where } from '@/lib/site.ts'

type Params = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return config.links.map((l) => ({ slug: l.slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const link = findLink((await params).slug)
  if (!link) return {}
  const title = `${link.title} with ${config.owner.name}`
  return { title, description: link.description ?? `${link.minutes} minutes · ${where(link)}`, openGraph: { title } }
}

export default async function BookingPage({ params }: Params) {
  const link = findLink((await params).slug)
  if (!link) notFound()
  return (
    <main className="page">
      <Booker
        link={{ slug: link.slug, title: link.title, description: link.description, minutes: link.minutes, where: where(link), question: link.question }}
        owner={{ name: config.owner.name, tagline: config.owner.tagline }}
        look={config.look}
        mark={mark(20)}
        horizon={horizon()}
      />
    </main>
  )
}
