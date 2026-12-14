#!/usr/bin/env node
/**
 * trace-logo.mjs: turn a flat raster logo (PNG) into one SVG path, then measure how well it matches.
 * No dependencies; Node.js 18+.
 *
 *   node trace-logo.mjs logo.png                          -> logo.svg + a JSON fidelity report
 *   node trace-logo.mjs logo.png --out mark.svg --diff diff.png
 *   node trace-logo.mjs logo.png --color "#d0202a"        -> only the red parts (one run per color layer)
 *
 * Options
 *   --out <file>            SVG to write (default: <input>.svg)
 *   --diff <file>           PNG diff: white = in both, magenta = only in the original, green = only in the trace
 *   --tolerance <px>        how far simplified edges may stray from the traced outline (default 0.3;
 *                           0.5-0.7 gives a smaller path with slightly softer details)
 *   --corner <deg>          turns sharper than this stay sharp corners (default 38)
 *   --threshold <0..1>      coverage level the outline follows (default 0.5)
 *   --mode alpha|dark|light what counts as ink. Default: alpha if the image has real transparency, otherwise
 *                           dark or light, whichever differs from the background at the corners
 *   --color <hex>           ink is this color (with --color-range), for one layer of a multi-color logo
 *   --color-range <n>       RGB distance (0-441) at which a pixel stops counting as the color (default 120)
 *   --min-area <px2>        drop specks smaller than this (default 4)
 *   --crop                  fit the viewBox to the mark (2px margin) instead of keeping the source canvas
 *   --square                like --crop, but a square viewBox centred on the mark (for icons and favicons)
 *   --fill <css>            fill of the path (default currentColor, or the --color)
 *   --max-edge-error <px>   exit with code 2 when the outlines are further apart than this on average
 *                           (default 0.25). IoU is reported too, but on small marks it swings with a few
 *                           half-covered edge pixels, so the edge distance is the better gate
 *
 * Report fields: iou (overlap of trace and original, 1 = identical), maxPixelError (worst single-pixel
 * coverage difference, 0..1), meanEdgeErrorPx (average distance between the two outlines, in px).
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

process.on('uncaughtException', (e) => { console.error(`trace-logo: ${e.message}`); process.exit(1) })

/* ------------------------------------------------------------------ options */

const argv = process.argv.slice(2)
const flags = new Set(['crop', 'square', 'help'])
const opt = {}
const positional = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a.startsWith('--')) {
    const k = a.slice(2)
    opt[k] = flags.has(k) ? true : argv[++i]
  } else positional.push(a)
}
if (opt.help || !positional[0]) {
  console.error('Usage: node trace-logo.mjs <logo.png> [--out mark.svg] [--diff diff.png] [--tolerance 0.3] [--color "#hex"] [--crop]')
  process.exit(opt.help ? 0 : 1)
}
const input = positional[0]
const TOL = Number(opt.tolerance ?? 0.3)
const CORNER = Number(opt.corner ?? 38)
const ISO = Number(opt.threshold ?? 0.5)
const MIN_AREA = Number(opt['min-area'] ?? 4)
const MAX_EDGE = Number(opt['max-edge-error'] ?? 0.25)
const out = opt.out ?? input.replace(/\.png$/i, '') + '.svg'

/* --------------------------------------------------------------- PNG decode */

function decodePng(file) {
  const b = fs.readFileSync(file)
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error(`${file} is not a PNG`)
  let o = 8, ihdr, plte, trns
  const idat = []
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), data = b.subarray(o + 8, o + 8 + len)
    if (type === 'IHDR') ihdr = data
    else if (type === 'PLTE') plte = data
    else if (type === 'tRNS') trns = data
    else if (type === 'IDAT') idat.push(data)
    o += 12 + len
  }
  const w = ihdr.readUInt32BE(0), h = ihdr.readUInt32BE(4), depth = ihdr[8], ct = ihdr[9]
  if (ihdr[12] !== 0) throw new Error('Interlaced PNGs are not supported: re-save the image without interlacing')
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct]
  if (!channels) throw new Error(`Unsupported PNG color type ${ct}`)
  const bitsPerPixel = channels * depth, bpp = Math.max(1, bitsPerPixel >> 3), stride = Math.ceil((w * bitsPerPixel) / 8)
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const rows = Buffer.alloc(h * stride)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? rows[dst + x - bpp] : 0, up = y ? rows[dst - stride + x] : 0, c = x >= bpp && y ? rows[dst - stride + x - bpp] : 0
      let v = raw[src + x]
      if (f === 1) v += a
      else if (f === 2) v += up
      else if (f === 3) v += (a + up) >> 1
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c }
      rows[dst + x] = v & 255
    }
  }
  const max = (1 << Math.min(depth, 8)) - 1
  const sample = (y, s) => {
    const row = y * stride
    if (depth === 8) return rows[row + s]
    if (depth === 16) return rows[row + s * 2]
    const bit = s * depth, shift = 8 - depth - (bit & 7)
    return (rows[row + (bit >> 3)] >> shift) & max
  }
  const scale = depth < 8 && ct !== 3 ? 255 / max : 1
  const rgba = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, s = x * channels
    let r, g, bl, al = 255
    if (ct === 3) {
      const p = sample(y, s); r = plte[p * 3]; g = plte[p * 3 + 1]; bl = plte[p * 3 + 2]; if (trns && p < trns.length) al = trns[p]
    } else if (ct === 0 || ct === 4) {
      const raw0 = sample(y, s); r = g = bl = Math.round(raw0 * scale)
      if (ct === 4) al = sample(y, s + 1)
      else if (trns && raw0 === (depth === 16 ? trns[0] : trns.readUInt16BE(0))) al = 0
    } else {
      r = sample(y, s); g = sample(y, s + 1); bl = sample(y, s + 2)
      if (ct === 6) al = sample(y, s + 3)
      else if (trns && depth === 8 && r === trns.readUInt16BE(0) && g === trns.readUInt16BE(2) && bl === trns.readUInt16BE(4)) al = 0
    }
    rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = bl; rgba[i + 3] = al
  }
  return { w, h, rgba }
}

/* ------------------------------------------------------- minimal PNG encode */

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (buf) => { let c = 0xffffffff; for (const x of buf) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, c])
}
function encodePng(file, w, h, rgba) {
  const raw = Buffer.alloc(h * (w * 4 + 1))
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4)
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
}

/* ------------------------------------------------------------ coverage map */

const { w, h, rgba } = decodePng(input)
const lum = (i) => (0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]) / 255
const cov = new Float32Array(w * h)
let mode = opt.color ? 'color' : opt.mode
if (!mode) {
  let clear = 0
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 128) clear++
  if (clear > w * h * 0.01) mode = 'alpha'
  else {
    const corners = [0, w - 1, (h - 1) * w, h * w - 1].map((p) => lum(p * 4)).sort((a, b) => a - b)
    mode = (corners[1] + corners[2]) / 2 > 0.5 ? 'dark' : 'light'
  }
}
if (mode === 'alpha') {
  for (let p = 0; p < w * h; p++) cov[p] = rgba[p * 4 + 3] / 255
} else if (mode === 'color') {
  const hex = String(opt.color).replace('#', '')
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
  const target = [0, 2, 4].map((k) => parseInt(full.slice(k, k + 2), 16))
  if (target.some(Number.isNaN)) throw new Error(`--color must be a hex color, got ${opt.color}`)
  const range = Number(opt['color-range'] ?? 120)
  for (let p = 0; p < w * h; p++) {
    const i = p * 4, d = Math.hypot(rgba[i] - target[0], rgba[i + 1] - target[1], rgba[i + 2] - target[2])
    cov[p] = Math.max(0, Math.min(1, 1 - d / range)) * (rgba[i + 3] / 255)
  }
} else if (mode === 'dark' || mode === 'light') {
  // Normalise between the background (corners) and the ink extreme, so 0.5 sits on the real edge.
  const corners = [0, w - 1, (h - 1) * w, h * w - 1].map((p) => lum(p * 4)).sort((a, b) => a - b)
  const bg = (corners[1] + corners[2]) / 2
  const all = Array.from({ length: w * h }, (_, p) => lum(p * 4)).sort((a, b) => a - b)
  const ink = mode === 'dark' ? all[Math.floor(all.length * 0.01)] : all[Math.floor(all.length * 0.99)]
  const span = bg - ink || 1e-6
  for (let p = 0; p < w * h; p++) cov[p] = Math.max(0, Math.min(1, (bg - lum(p * 4)) / span)) * (rgba[p * 4 + 3] / 255)
} else throw new Error(`Unknown --mode ${mode}`)

// Average ink color, weighted by coverage: the fill to use for a faithful color version.
let sr = 0, sg = 0, sb = 0, sw = 0
for (let p = 0; p < w * h; p++) if (cov[p] > 0.9) { sr += rgba[p * 4]; sg += rgba[p * 4 + 1]; sb += rgba[p * 4 + 2]; sw++ }
const inkColor = sw ? '#' + [sr, sg, sb].map((v) => Math.round(v / sw).toString(16).padStart(2, '0')).join('') : null

/* ------------------------------------------- marching squares -> loops */

const C = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : cov[y * w + x])
const lerp = (a, b) => (ISO - a) / (b - a)
const next = new Map()
const key = (p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`
for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
  const tl = C(x, y), tr = C(x + 1, y), br = C(x + 1, y + 1), bl = C(x, y + 1)
  const code = ((tl >= ISO) << 3) | ((tr >= ISO) << 2) | ((br >= ISO) << 1) | (bl >= ISO)
  if (code === 0 || code === 15) continue
  const cx = x + 0.5, cy = y + 0.5
  const T = [cx + lerp(tl, tr), cy], R = [cx + 1, cy + lerp(tr, br)], B = [cx + lerp(bl, br), cy + 1], L = [cx, cy + lerp(tl, bl)]
  // Edges keep the ink on one side, so outer outlines and holes wind in opposite directions.
  const segs = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[R, T]], 5: [[L, T], [R, B]], 6: [[B, T]], 7: [[L, T]],
    8: [[T, L]], 9: [[T, B]], 10: [[T, R], [B, L]], 11: [[T, R]], 12: [[R, L]], 13: [[R, B]], 14: [[B, L]] }[code]
  for (const [a, b] of segs) next.set(key(a), [a, b])
}
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2
const used = new Set(), loops = []
for (const [k0] of next) {
  if (used.has(k0)) continue
  const loop = []
  let k = k0
  while (!used.has(k) && next.has(k)) { used.add(k); const [p, q] = next.get(k); loop.push(p); k = key(q) }
  if (loop.length > 2 && Math.abs(area(loop)) >= MIN_AREA) loops.push(loop)
}
if (!loops.length) { console.error('No ink found: try --mode, --color or --threshold'); process.exit(1) }

/* ----------------------------------------------- simplify and fit curves */

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
const turn = (p, q, r) => {
  let d = Math.abs(Math.atan2(r[1] - q[1], r[0] - q[0]) - Math.atan2(q[1] - p[1], q[0] - p[0])) * 180 / Math.PI
  return d > 180 ? 360 - d : d
}
function rdp(pts, eps) {
  if (pts.length < 3) return pts
  const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1e-9
  let max = 0, idx = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len
    if (d > max) { max = d; idx = i }
  }
  if (max <= eps) return [a, b]
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)]
}
function simplifyClosed(loop, eps) {
  let i0 = 0
  for (let i = 0; i < loop.length; i++) if (loop[i][0] + loop[i][1] < loop[i0][0] + loop[i0][1]) i0 = i
  const r = [...loop.slice(i0), ...loop.slice(0, i0)]
  let i1 = 0, best = 0
  for (let i = 0; i < r.length; i++) { const d = dist(r[i], r[0]); if (d > best) { best = d; i1 = i } }
  return [...rdp(r.slice(0, i1 + 1), eps).slice(0, -1), ...rdp([...r.slice(i1), r[0]], eps).slice(0, -1)]
}
const intersect = (a, b, c, d) => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]
  if (Math.abs(den) < 1e-9) return null
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den
  return [a[0] + t * r[0], a[1] + t * r[1]]
}
// Anti-aliasing turns square corners into ~1px bevels: put the sharp corner back where the edges meet.
function recoverCorners(poly) {
  for (let changed = true; changed && poly.length > 4;) {
    changed = false
    const n = poly.length
    for (let i = 0; i < n; i++) {
      const p0 = poly[(i - 1 + n) % n], p1 = poly[i], p2 = poly[(i + 1) % n], p3 = poly[(i + 2) % n]
      if (dist(p1, p2) < 2.6 && dist(p0, p1) > 5 && dist(p2, p3) > 5 && turn(p0, p1, p2) + turn(p1, p2, p3) > 60) {
        const x = intersect(p0, p1, p2, p3)
        if (x && dist(x, [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2]) < 2.6) {
          poly.splice(i, 1, x); poly.splice((i + 1) % poly.length, 1); changed = true; break
        }
      }
    }
  }
  return poly
}
const digits = Math.max(w, h) <= 128 ? 2 : 1
const f = (n) => String(+n.toFixed(digits))
// Corners stay sharp; everything between them becomes Catmull-Rom curves, with tangents clamped so a
// curve next to a long straight edge can't overshoot.
function toPath(poly) {
  const n = poly.length, P = (i) => poly[((i % n) + n) % n]
  const corner = poly.map((q, i) => {
    const p = P(i - 1), r = P(i + 1), t = turn(p, q, r)
    return t >= CORNER || (Math.min(dist(p, q), dist(q, r)) > 14 && t > 20)
  })
  const isCorner = (i) => corner[((i % n) + n) % n]
  let start = corner.indexOf(true); if (start < 0) start = 0
  let d = `M${f(P(start)[0])} ${f(P(start)[1])}`
  for (let k = 0; k < n; k++) {
    const i = start + k, p1 = P(i), p2 = P(i + 1)
    if (isCorner(i) && isCorner(i + 1)) { d += `L${f(p2[0])} ${f(p2[1])}`; continue }
    const p0 = isCorner(i) ? p1 : P(i - 1), p3 = isCorner(i + 1) ? p2 : P(i + 2), seg = dist(p1, p2)
    const clamp = (v) => { const m = Math.hypot(v[0], v[1]), lim = seg * 0.4; return m > lim ? [v[0] * lim / m, v[1] * lim / m] : v }
    const t1 = clamp([(p2[0] - p0[0]) / 6, (p2[1] - p0[1]) / 6]), t2 = clamp([(p3[0] - p1[0]) / 6, (p3[1] - p1[1]) / 6])
    d += `C${f(p1[0] + t1[0])} ${f(p1[1] + t1[1])} ${f(p2[0] - t2[0])} ${f(p2[1] - t2[1])} ${f(p2[0])} ${f(p2[1])}`
  }
  return d + 'Z'
}
const polys = loops.map((l) => recoverCorners(simplifyClosed(l, TOL)))
const holes = loops.filter((l) => Math.sign(area(l)) !== Math.sign(area(loops.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a))))).length
const d = polys.map(toPath).join('')

/* ------------------------------------------ verify: rasterise and compare */

function flatten(dstr) {
  const t = dstr.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/g), shapes = []
  let cur = [], i = 0, pen
  while (i < t.length) {
    const c = t[i++]
    if (c === 'M') { if (cur.length) shapes.push(cur); pen = [+t[i++], +t[i++]]; cur = [pen] }
    else if (c === 'L') { pen = [+t[i++], +t[i++]]; cur.push(pen) }
    else if (c === 'C') {
      const c1 = [+t[i++], +t[i++]], c2 = [+t[i++], +t[i++]], e = [+t[i++], +t[i++]]
      for (let s = 1; s <= 12; s++) {
        const u = s / 12, v = 1 - u
        cur.push([v * v * v * pen[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * e[0],
          v * v * v * pen[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * e[1]])
      }
      pen = e
    } else if (c === 'Z') { shapes.push(cur); cur = [] }
  }
  return shapes
}
const shapes = flatten(d), SS = 4
const traced = new Float32Array(w * h)
for (let y = 0; y < h; y++) for (let sy = 0; sy < SS; sy++) {
  const yy = y + (sy + 0.5) / SS, xs = []
  for (const s of shapes) for (let k = 0; k < s.length; k++) {
    const a = s[k], b = s[(k + 1) % s.length]
    if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
  }
  xs.sort((a, b) => a - b)
  for (let k = 0; k + 1 < xs.length; k += 2) { // even-odd spans
    const x0 = Math.max(0, xs[k]), x1 = Math.min(w, xs[k + 1])
    for (let x = Math.floor(x0); x < Math.ceil(x1) && x < w; x++) for (let sx = 0; sx < SS; sx++) {
      const xx = x + (sx + 0.5) / SS
      if (xx >= x0 && xx < x1) traced[y * w + x] += 1 / (SS * SS)
    }
  }
}
let inter = 0, union = 0, absErr = 0, maxErr = 0, perimeter = 0
for (const s of shapes) for (let k = 0; k < s.length; k++) perimeter += dist(s[k], s[(k + 1) % s.length])
const diff = opt.diff ? Buffer.alloc(w * h * 4) : null
for (let p = 0; p < w * h; p++) {
  const a = cov[p], c = Math.min(1, traced[p]), e = Math.abs(a - c)
  absErr += e; maxErr = Math.max(maxErr, e)
  if (a >= 0.5 && c >= 0.5) inter++
  if (a >= 0.5 || c >= 0.5) union++
  if (diff) {
    const strong = e > 0.15, i = p * 4
    diff[i] = strong ? (a > c ? 255 : 0) : Math.round(255 * a)
    diff[i + 1] = strong ? (c > a ? 255 : 0) : Math.round(255 * c)
    diff[i + 2] = strong ? (a > c ? 255 : 0) : Math.round(255 * a)
    diff[i + 3] = 255
  }
}
if (diff) encodePng(opt.diff, w, h, diff)

/* ------------------------------------------------------------------ write */

let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
for (const s of shapes) for (const [x, y] of s) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y) }
const side = Math.max(maxX - minX, maxY - minY) + 4
const viewBox = opt.square
  ? [(minX + maxX - side) / 2, (minY + maxY - side) / 2, side, side].map((v) => f(v))
  : opt.crop
    ? [minX - 2, minY - 2, maxX - minX + 4, maxY - minY + 4].map((v) => f(v))
    : [0, 0, w, h]
const fill = opt.fill ?? (mode === 'color' ? opt.color : 'currentColor')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(' ')}" width="${viewBox[2]}" height="${viewBox[3]}">\n` +
  `  <path fill="${fill}" fill-rule="evenodd" d="${d}"/>\n</svg>\n`
fs.writeFileSync(out, svg)

const iou = union ? inter / union : 1
const edgeError = absErr / (perimeter || 1)
const report = {
  input: path.basename(input), size: [w, h], mode, inkColor,
  outlines: polys.length, holes, points: polys.reduce((s, p) => s + p.length, 0),
  pathBytes: d.length, svgBytes: Buffer.byteLength(svg),
  iou: +iou.toFixed(5), maxPixelError: +maxErr.toFixed(3), meanEdgeErrorPx: +edgeError.toFixed(3),
  bbox: [minX, minY, maxX, maxY].map((v) => +v.toFixed(1)), viewBox: viewBox.join(' '),
  out, ...(opt.diff ? { diff: opt.diff } : {}),
}
console.log(JSON.stringify(report, null, 2))
if (edgeError > MAX_EDGE) {
  console.error(`The outlines differ by ${edgeError.toFixed(2)}px on average (limit ${MAX_EDGE}): check --mode, --threshold or --color, or redraw the mark by hand.`)
  process.exit(2)
}
