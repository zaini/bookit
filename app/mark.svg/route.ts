import config from '@/bookit.config.ts'
import { markSvg } from '@/lib/dither.ts'

/** The dithered mark as the tab icon. */
export function GET() {
  return new Response(markSvg(config.look.mark, config.look.accent, 32), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' } })
}
