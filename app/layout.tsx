import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import '@fontsource-variable/instrument-sans'
import './globals.css'
import config from '@/bookit.config.ts'
import { tint } from '@/lib/dither.ts'

export const metadata: Metadata = {
  metadataBase: new URL(config.site.url),
  title: config.site.title,
  description: `Book a time with ${config.owner.name}.`,
  icons: { icon: '/mark.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  const { accent, theme } = config.look
  // The accent and the tints worked out from it, as CSS variables for globals.css.
  const vars = { '--accent': accent, '--tint': tint(accent, 0.84), '--tint-soft': tint(accent, 0.93) } as CSSProperties
  return (
    <html lang="en" data-theme={theme} style={vars}>
      <body>{children}</body>
    </html>
  )
}
