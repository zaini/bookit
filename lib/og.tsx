import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import config from '../bookit.config.ts'
import { horizonSvg, markSvg } from './dither.ts'

/** Link previews, 1200×630: the mark and name, the headline, a line under it, and the dithered horizon rising right. */
export const size = { width: 1200, height: 630 }
const font = (w: number) => readFile(join(process.cwd(), `node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-${w}-normal.woff`))
const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`

export async function preview(title: string, line: string) {
  const { accent } = config.look
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#f2f4f1', color: '#121a15', fontFamily: 'IS', position: 'relative', padding: '64px 72px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30, color: '#5f6a63' }}>
          <img src={svg(markSvg(config.look.mark, accent, 44))} width={44} height={44} />
          {config.owner.name}{config.owner.tagline ? ` · ${config.owner.tagline}` : ''}
        </div>
        <div style={{ marginTop: 70, fontSize: 84, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1, maxWidth: 760 }}>{title}</div>
        <div style={{ marginTop: 'auto', fontSize: 30, color: '#5f6a63', maxWidth: 560 }}>{line}</div>
        <img src={svg(horizonSvg(accent, 70, 52, 8))} width={560} height={416} style={{ position: 'absolute', right: 0, bottom: 0 }} />
      </div>
    ),
    { ...size, fonts: [{ name: 'IS', data: await font(400), weight: 400 }, { name: 'IS', data: await font(500), weight: 500 }] },
  )
}
