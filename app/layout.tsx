import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import '@fontsource-variable/instrument-sans'
import './globals.css'
import config from '@/bookit.config.ts'

export const metadata: Metadata = {
  metadataBase: new URL(config.site.url),
  title: config.site.title,
  description: `Book a time with ${config.owner.name}.`,
  icons: { icon: '/mark.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  const { accent, theme } = config.look
  // The accent as a CSS variable; globals.css works out the tints from it (and the dark versions).
  const vars = { '--accent': accent } as CSSProperties
  return (
    <html lang="en" data-theme={theme} style={vars}>
      <body>{children}</body>
    </html>
  )
}
