// Smoke test: builds the app + scene into a fake browser (jsdom) and scrolls through all 5 stops.
// Run with:  npm test
import { JSDOM } from 'jsdom'
import * as esbuild from 'esbuild'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let failed = 0
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) failed++ }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const bundle = async (entry, extra = {}) =>
  (await esbuild.build({
    entryPoints: [path.join(root, entry)], bundle: true, write: false, format: 'iife',
    jsx: 'automatic', loader: { '.css': 'empty', '.woff': 'empty', '.woff2': 'empty' },
    define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'error', ...extra,
  })).outputFiles[0].text

function makeWindow(html, width) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' })
  const w = dom.window
  const noop = () => {}
  const ctx = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true } })
  w.HTMLCanvasElement.prototype.getContext = function () { return this.id === 'gl' ? null : ctx }
  w.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop })
  Object.defineProperty(w, 'innerWidth', { get: () => width })
  Object.defineProperty(w, 'innerHeight', { get: () => 800 })
  Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', { get: () => 800 })
  w.scrollTo = (o) => { w.__Y = o.top }
  let Y = 0
  Object.defineProperty(w, 'scrollY', { get: () => (w.__Y ?? Y), configurable: true })
  w.setY = (v) => { w.__Y = v }
  w.errors = []
  w.addEventListener('error', (e) => w.errors.push(e.message))
  return w
}

// ── 1. 3D scene logic with a fake renderer ──
console.log('Scene')
{
  const w = makeWindow('<canvas id="gl"></canvas>', 390)
  w.eval(await bundle('test/scene-entry.mjs'))
  let loop, renders = 0, last = -1
  const errs = []
  const renderer = { setPixelRatio() {}, setSize() {}, render() { renders++ }, setAnimationLoop(fn) { loop = fn }, dispose() {} }
  const scene = w.__createScene(w.document.getElementById('gl'), {
    getProgress: () => w.__P, onFrame: (p) => { last = p }, createRenderer: () => renderer, onError: (e) => errs.push(e),
  })
  ok(!!scene, 'scene created')
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    w.__P = p
    for (let i = 0; i < 160; i++) loop()
    ok(Math.abs(last - p) < 0.02, `frame loop settles at progress ${p}`)
  }
  ok(errs.length === 0, 'no errors thrown in 800 frames (' + (errs[0] ? errs[0].message : 'clean') + ')')
  ok(renders >= 800, 'renderer drew every frame')
  scene.dispose()
  ok(true, 'dispose ran')
}

// ── 2. The React app without WebGL (fallback path) ──
for (const width of [390, 1280]) {
  console.log(`App @ ${width}px`)
  const w = makeWindow('<!doctype html><body><div id="root"></div></body>', width)
  const errs = []
  w.console.error = (...a) => errs.push(a.join(' '))
  w.eval(await bundle('src/main.jsx'))
  await wait(300)
  const stops = () => [...w.document.querySelectorAll('.st')].map((s) => Math.round(+s.style.opacity))
  ok(stops().join() === '1,0,0,0,0', 'hero visible at the top')
  const inertNow = () => [...w.document.querySelectorAll('.st')].map((x) => (x.hasAttribute('inert') ? 1 : 0)).join()
  ok(inertNow() === '0,1,1,1,1', 'hidden stops are inert (not reachable by keyboard / screen reader)')
  ok(w.document.querySelectorAll('.st').length === 5 && w.document.querySelectorAll('.sn').length === 5, '5 stops, 5 scroll screens')
  for (const [i, p] of [[1, 0.25], [2, 0.5], [3, 0.75], [4, 1]]) {
    w.setY(p * 3200)
    await wait(120)
    const s = stops()
    ok(s[i] === 1 && s.reduce((a, b) => a + b) === 1, `stop ${i + 1} is the only one showing at ${p * 100}%`)
    ok(inertNow().split(',').filter((v) => v === '0').length === 1 && inertNow().split(',')[i] === '0', `only stop ${i + 1} is interactive`)
  }
  ok(w.document.querySelector('.big span').textContent === '68', 'edge counter reaches 68')
  const text = w.document.body.textContent
  ok(text.includes('Sample dashboard data') && text.includes('Trading involves risk'), 'risk and sample-data disclaimers present')
  ok(text.includes('never asks for your password'), 'official-channels warning present')
  const links = [...w.document.querySelectorAll('a[href]')].map((a) => a.href)
  ok(links.some((h) => h.includes('app.synthedgeapp.co.zw/login')), 'login link')
  ok(links.some((h) => h.includes('app.synthedgeapp.co.zw/register')), 'register link')
  ok(links.some((h) => h.includes('instagram.com/synthedge_app')) && links.some((h) => h.includes('t.me/synthedge_app')) && links.some((h) => h.includes('wa.me/263775761244')), 'instagram, telegram, whatsapp links')
  ok(!w.document.querySelector('[aria-label="YouTube"]'), 'YouTube icon hidden until a URL is set')
  const watch = [...w.document.querySelectorAll('button')].find((b) => b.textContent.includes('Watch a replay'))
  watch.click()
  await wait(50)
  ok(w.document.querySelector('.vm').classList.contains('on'), 'Watch a replay opens the video')
  w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }))
  await wait(50)
  ok(!w.document.querySelector('.vm').classList.contains('on'), 'Escape closes the video')
  const real = errs.filter((e) => !/WebGL|not implemented|Could not parse CSS/i.test(e))
  ok(real.length === 0 && w.errors.length === 0, 'no runtime errors' + (real[0] ? ': ' + real[0].slice(0, 120) : ''))
  w.close()
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
