#!/usr/bin/env node
/**
 * render-check.mjs: look at a logo the way people will see it, with headless Chrome, Edge or Chromium.
 * No dependencies; Node.js 18+.
 *
 *   node render-check.mjs logo.svg                         sizes x light/dark sheet -> logo-check.png
 *   node render-check.mjs logo.svg --time 0,600,1200,4000  one sheet per animation time
 *   node render-check.mjs logo.svg --reduced-motion        what reduced-motion visitors see
 *   node render-check.mjs logo.svg --sizes 180 --bg transparent --out apple-touch-icon.png   export a PNG
 *   node render-check.mjs page.html --time 0,2000          any page (e.g. a server-rendered component)
 *
 * Options
 *   --out <file.png>     output (default <input>-check.png; with several times, -<ms> is added)
 *   --sizes <px,...>     sizes to draw an SVG at (default 16,24,32,48,96,256)
 *   --themes <list>      rows: light, dark, or any CSS color (default light,dark). A "dark" row also puts
 *                        class="dark" on its cell, for logos that follow a .dark theme class
 *   --time <ms,...>      pause every animation (CSS, Web Animations, SMIL) at these times (default 0 = as loaded)
 *   --reduced-motion     emulate prefers-reduced-motion: reduce
 *   --bg transparent     transparent PNG with no labels or padding (for exporting icons; one size)
 *   --ink <css color>    the text color (currentColor) in every row, e.g. --ink "#fff" for a white icon
 *   --width, --height    viewport for an HTML page (default 1280 x 800)
 *   --scale <n>          device pixel ratio (default 2)
 *   --chrome <path>      browser executable (or set CHROME_PATH)
 *
 * Headless Chrome does not advance CSS animations by itself, so a plain screenshot always shows time 0.
 * This script seeks every animation to each --time before the capture, which makes frames repeatable.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

process.on('uncaughtException', (e) => { console.error(`render-check: ${e.message}`); process.exit(1) })

const argv = process.argv.slice(2)
const flags = new Set(['reduced-motion', 'help'])
const opt = {}
const positional = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a.startsWith('--')) { const k = a.slice(2); opt[k] = flags.has(k) ? true : argv[++i] } else positional.push(a)
}
if (opt.help || !positional[0]) {
  console.error('Usage: node render-check.mjs <logo.svg|page.html> [--sizes 16,32,96] [--themes light,dark] [--time 0,800] [--reduced-motion] [--out file.png]')
  process.exit(opt.help ? 0 : 1)
}

const input = path.resolve(positional[0])
const isSvg = /\.svg$/i.test(input)
const transparent = opt.bg === 'transparent'
const sizes = String(opt.sizes ?? (transparent ? '512' : '16,24,32,48,96,256')).split(',').map(Number).filter(Boolean)
const themes = transparent ? ['transparent'] : String(opt.themes ?? 'light,dark').split(',').map((s) => s.trim()).filter(Boolean)
const times = String(opt.time ?? '0').split(',').map(Number)
const scale = Number(opt.scale ?? (transparent ? 1 : 2))
const base = (opt.out ?? input.replace(/\.(svg|html?)$/i, '') + '-check.png').replace(/\.png$/i, '')
const outFor = (t) => path.resolve(times.length > 1 ? `${base}-${t}.png` : `${base}.png`)

function findBrowser() {
  const env = opt.chrome ?? process.env.CHROME_PATH
  if (env) return env
  const local = process.env.LOCALAPPDATA ?? ''
  const fixed = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(local, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ]
  for (const p of fixed) if (fs.existsSync(p)) return p
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) {
      const p = path.join(dir, name)
      if (fs.existsSync(p)) return p
    }
  }
  throw new Error('No Chrome, Edge or Chromium found: pass --chrome <path> or set CHROME_PATH')
}

// Pause every animation at T ms. Runs on load and again on the next frame, after late-starting animations.
const SEEK = `<script>
const T = Number(location.hash.slice(1)) || 0
const seek = () => {
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = T }
  for (const s of document.querySelectorAll('svg')) { try { s.pauseAnimations(); s.setCurrentTime(T / 1000) } catch {} }
}
seek(); requestAnimationFrame(seek)
</script>`

let page, width, height
if (isSvg) {
  const svg = fs.readFileSync(input, 'utf8').replace(/<\?xml[^>]*\?>/, '').replace(/<!DOCTYPE[^>]*>/i, '').trim()
  if (!/viewBox=/i.test(svg.slice(0, svg.indexOf('>')))) console.error('render-check: the <svg> has no viewBox, so it may not scale to the requested sizes')
  const bgOf = (t) => (t === 'light' ? '#ffffff' : t === 'dark' ? '#0b0b0f' : t === 'transparent' ? 'transparent' : t)
  const inkOf = (t) => opt.ink ?? (t === 'dark' ? '#f4f4f5' : t === 'light' ? '#0f172a' : 'inherit')
  const pad = transparent ? 0 : 12, label = transparent ? 0 : 18
  const rowH = Math.max(...sizes) + pad * 2 + label
  width = sizes.reduce((s, z) => s + z + pad * 2, 0)
  height = rowH * themes.length
  const rows = themes.map((t) => `<div class="row" style="background:${bgOf(t)};color:${inkOf(t)}">${sizes.map((z) =>
    `<div class="cell${t === 'dark' ? ' dark' : ''}" style="padding:${pad}px"><div class="logo" style="width:${z}px;height:${z}px">${svg}</div>${
      label ? `<div class="label">${z}px · ${t}</div>` : ''}</div>`).join('')}</div>`).join('')
  page = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:transparent}
.row{display:flex;align-items:flex-end;height:${rowH}px}
.cell{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;box-sizing:border-box}
.logo{display:flex;align-items:center;justify-content:center}
.logo>svg{display:block;width:100%;height:100%}
.label{font:10px/18px system-ui,sans-serif;opacity:.6;white-space:nowrap}
</style></head><body>${rows}${SEEK}</body></html>`
} else {
  page = fs.readFileSync(input, 'utf8')
  page = page.includes('</body>') ? page.replace('</body>', `${SEEK}</body>`) : page + SEEK
  width = Number(opt.width ?? 1280)
  height = Number(opt.height ?? 800)
}

const browser = findBrowser()
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'render-check-'))
// Keep the page next to the input so relative URLs (images, CSS) in an HTML page still resolve.
const pageFile = isSvg ? path.join(work, 'page.html') : path.join(path.dirname(input), `.render-check-${process.pid}.html`)
fs.writeFileSync(pageFile, page)
try {
  for (const t of times) {
    const out = outFor(t)
    const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${path.join(work, 'profile')}`, `--force-device-scale-factor=${scale}`,
      `--window-size=${Math.ceil(width)},${Math.ceil(height)}`, `--screenshot=${out}`]
    if (opt['reduced-motion']) args.push('--force-prefers-reduced-motion')
    if (transparent) args.push('--default-background-color=00000000')
    args.push(`${pathToFileURL(pageFile).href}#${t}`)
    execFileSync(browser, args, { stdio: 'ignore', timeout: 60_000 })
    if (!fs.existsSync(out)) throw new Error(`the browser wrote no screenshot for t=${t}ms`)
    console.log(out)
  }
} finally {
  fs.rmSync(work, { recursive: true, force: true })
  if (!isSvg) fs.rmSync(pageFile, { force: true })
}
