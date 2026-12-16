import type { Look } from './types.ts'

/**
 * The dither look: shapes described as an intensity from 0 to 1 at each point, turned into pixels with a 4×4 Bayer
 * matrix. Everything returns plain SVG so it renders the same on the page, in the tab icon and in link previews.
 */
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map((r) => r.map((v) => (v + 0.5) / 16))

type Field = (u: number, v: number) => number

/** The marks, drawn in a square from -1 to 1. */
const marks: Record<Look['mark'], Field> = {
  calendar(u, v) {
    const ax = Math.abs(u)
    if (!(ax < 0.82 && v > -0.72 && v < 0.86)) return (Math.abs(u + 0.4) < 0.08 || Math.abs(u - 0.4) < 0.08) && v > -0.94 && v < -0.58 ? 1 : 0
    if (v < -0.38 || ax > 0.68 || v > 0.72) return 1
    const gx = ((u + 0.68) / 1.36) * 3, gy = ((v + 0.38) / 1.1) * 3, cx = gx % 1, cy = gy % 1
    if (Math.floor(gx) === 1 && Math.floor(gy) === 1) return cx > 0.15 && cx < 0.85 && cy > 0.15 && cy < 0.85 ? 1 : 0.1
    return cx > 0.28 && cx < 0.72 && cy > 0.28 && cy < 0.72 ? 0.5 : 0.04 + 0.22 * ((v + 0.38) / 1.1)
  },
  clock(u, v) {
    const r = Math.hypot(u, v)
    if (r > 0.92) return 0
    if (r > 0.76) return 1
    const hand = (a: number, len: number) => { const px = Math.cos(a), py = Math.sin(a), t = u * px + v * py; return t > -0.05 && t < len && Math.abs(-u * py + v * px) < 0.09 }
    if (hand(-Math.PI / 2, 0.58) || hand(0.35, 0.44) || r < 0.11) return 1
    return 0.1 + 0.5 * (1 - (v + 1) / 2) * (1 - r)
  },
  hourglass(u, v) {
    if (Math.abs(v) > 0.9 || Math.abs(u) > 0.75) return 0
    if (Math.abs(v) > 0.76) return 1
    const half = (Math.abs(v) / 0.76) * 0.6 + 0.07
    if (Math.abs(u) > half + 0.11) return 0
    if (Math.abs(u) > half) return 1
    return v > 0 ? 0.35 + 0.6 * (v / 0.76) : v < -0.45 ? 0.5 : 0.06
  },
  sun(u, v) {
    const r = Math.hypot(u, v)
    if (v > 0.35) return v < 0.5 ? 1 : 0.1 + 0.3 * (1 - (v - 0.5) / 0.5)
    if (r < 0.6) return 0.4 + 0.6 * (1 - r / 0.6)
    return v < 0.3 && r > 0.74 && r < 0.94 && Math.abs(Math.sin(Math.atan2(v, u) * 5)) > 0.8 ? 1 : 0
  },
}

/** A field as SVG pixels, `n` cells square, in one colour. Runs of pixels are merged to keep the markup small. */
function pixels(field: (x: number, y: number) => number, cols: number, rows: number, color: string, cell = 1) {
  let d = ''
  for (let y = 0; y < rows; y++) {
    let run = -1
    for (let x = 0; x <= cols; x++) {
      const on = x < cols && field(x, y) > BAYER[y % 4]![x % 4]!
      if (on && run < 0) run = x
      if (!on && run >= 0) { d += `M${run * cell} ${y * cell}h${(x - run) * cell}v${cell}h${-(x - run) * cell}z`; run = -1 }
    }
  }
  return `<path fill="${color}" d="${d}"/>`
}

/** The mark as an SVG string, `size` pixels square on screen, drawn on a 24-cell grid. */
export function markSvg(kind: Look['mark'], color: string, size = 24) {
  const n = 24
  const f = marks[kind]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">${pixels((x, y) => f(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1), n, n, color)}</svg>`
}

/**
 * A low dithered horizon rising to the right, the zedstreet motif: used quietly on the confirmation and empty states.
 * `cols`×`rows` cells of `cell` px, fading from `color` at the ridge to nothing below.
 */
export function horizonSvg(color: string, cols = 160, rows = 16, cell = 4) {
  const ridge = (x: number) => { const u = x / (cols - 1); return rows * (1 - (0.15 + 0.75 * (u * u * (3 - 2 * u)))) }
  const field = (x: number, y: number) => { const top = ridge(x); if (y < top - 0.5) return 0; return y < top + 0.7 ? 1 : 0.7 - 0.6 * ((y - top) / (rows - top + 1)) }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cell} ${rows * cell}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${pixels(field, cols, rows, color, cell)}</svg>`
}

/** Tints worked out from the accent: the open-day fill and a faint hover. */
export function tint(hex: string, amount: number) {
  const n = parseInt(hex.replace('#', ''), 16)
  const mix = (c: number) => Math.round(c + (255 - c) * amount)
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`
}
