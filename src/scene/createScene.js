import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────
//  The 3D market: a live candle chart that forms left → right as you scroll,
//  with the real product screens floating above it at each stop.
// ─────────────────────────────────────────────────────────────
const N = 110            // candles
const SPACING = 0.9      // distance between candles
const FLOOR_Y = -3.4
const PANEL_W = 6.4
const PANEL_H = 4.6      // matches the 1.39 aspect of the product screenshots
const PANEL_Y = 4.7
const PANEL_Z = 4

// x positions line up with where the camera is at each stop
const PANELS = [
  { img: '/panels/replay.jpg',  x: 31.2, ry: -0.15, chip: ['Replay #210', 'V75 · 1h', '#4aa585'] },
  { img: '/panels/journal.jpg', x: 52.5, ry:  0.15, chip: ['Plan followed', 'calm · logged', '#2f5bff'], chipRight: true },
  { img: '/panels/edge.jpg',    x: 73.9, ry: -0.15, chip: ['London session', 'biggest edge', '#4aa585'] },
  { img: '/panels/pricing.jpg', x: 95.3, ry:  0.15, chip: ['7-day free trial', 'cancel anytime', '#2f5bff'], chipRight: true },
]

const wide = () => window.innerWidth >= 700
const smoothstep = (x) => x * x * (3 - 2 * x)

function roundRect(c, x, y, w, h, r) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ getProgress:()=>number, onFrame:(p:number)=>void, createRenderer?:Function, onError?:Function }} opts
 * @returns {{ dispose:()=>void } | null}  null when WebGL is unavailable
 */
export function createScene(canvas, { getProgress, onFrame, createRenderer, onError }) {
  let renderer
  try {
    renderer = createRenderer
      ? createRenderer(canvas)
      : new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch (e) {
    return null
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let disposed = false
  const toDispose = []
  const track = (o) => { toDispose.push(o); return o }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, wide() ? 1.75 : 1.25))
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x0d0d0c, 0.017)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
  scene.add(new THREE.AmbientLight(0xfff4e6, 0.75))
  const sun = new THREE.DirectionalLight(0xffffff, 0.9)
  sun.position.set(5, 14, 10)
  scene.add(sun)

  // deterministic "random" so the chart looks the same on every visit
  let seed = 11
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

  // ── candles (+ faint mirrored reflection on desktop) ──
  const bodyGeo = track(new THREE.BoxGeometry(0.55, 1, 0.55))
  const wickGeo = track(new THREE.BoxGeometry(0.06, 1, 0.06))
  const upMat = track(new THREE.MeshStandardMaterial({ color: 0x4aa585, roughness: 0.7, metalness: 0 }))
  const dnMat = track(new THREE.MeshStandardMaterial({ color: 0xcf6257, roughness: 0.7, metalness: 0 }))
  const upRef = track(new THREE.MeshBasicMaterial({ color: 0x4aa585, transparent: true, opacity: 0.08 }))
  const dnRef = track(new THREE.MeshBasicMaterial({ color: 0xcf6257, transparent: true, opacity: 0.08 }))
  const live = new THREE.Group()
  const mirror = new THREE.Group()
  scene.add(live, mirror)
  const candles = []
  let price = 0
  for (let i = 0; i < N; i++) {
    const o = price
    const c = o + (rnd() - 0.5) * 0.9 + Math.sin(i * 0.09) * 0.12
    const h = Math.max(o, c) + rnd() * 0.5
    const l = Math.min(o, c) - rnd() * 0.5
    price = c
    const up = c >= o
    const make = (mat) => {
      const g = new THREE.Group()
      const body = new THREE.Mesh(bodyGeo, mat)
      const wick = new THREE.Mesh(wickGeo, mat)
      body.scale.y = Math.max(Math.abs(c - o), 0.12)
      body.position.y = (o + c) / 2
      wick.scale.y = h - l
      wick.position.y = (h + l) / 2
      g.add(body, wick)
      g.position.set(i * SPACING, 0, 0)
      return g
    }
    const a = make(up ? upMat : dnMat)
    const r = make(up ? upRef : dnRef)
    live.add(a)
    mirror.add(r)
    candles.push({ a, r, y: c })
  }
  mirror.scale.y = -1
  mirror.position.y = 2 * FLOOR_Y
  mirror.visible = wide()

  // ── floor, grid and the live price line ──
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(300, 60)),
    track(new THREE.MeshBasicMaterial({ color: 0x121211 }))
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, FLOOR_Y, 0)
  scene.add(floor)
  const grid = new THREE.GridHelper(300, 150, 0x34332f, 0x1f1f1d)
  grid.position.set(0, FLOOR_Y + 0.01, 0)
  scene.add(grid)
  track(grid.geometry)
  track(grid.material)
  const priceLine = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1, 0.04)),
    track(new THREE.MeshBasicMaterial({ color: 0x2f5bff, transparent: true, opacity: 0.9, depthWrite: false }))
  )
  scene.add(priceLine)

  // ── floating product screens with a small info chip each ──
  function makeChip([line1, line2, dot]) {
    const k = document.createElement('canvas')
    k.width = 512
    k.height = 128
    const ctx = k.getContext('2d')
    const tex = track(new THREE.CanvasTexture(k))
    const draw = () => {
      ctx.clearRect(0, 0, 512, 128)
      ctx.fillStyle = '#181816'
      roundRect(ctx, 4, 4, 504, 120, 20)
      ctx.fill()
      ctx.strokeStyle = 'rgba(241,236,224,.3)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = dot
      ctx.beginPath()
      ctx.arc(56, 64, 13, 0, 7)
      ctx.fill()
      ctx.fillStyle = '#f1ece0'
      ctx.font = '700 38px "DM Sans", sans-serif'
      ctx.fillText(line1, 90, 62)
      ctx.fillStyle = '#9a958a'
      ctx.font = '500 26px "DM Sans", sans-serif'
      ctx.fillText(line2, 90, 100)
      tex.needsUpdate = true
    }
    draw()
    // redraw once the web fonts are ready so the chip text uses DM Sans
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('700 38px "DM Sans"'), document.fonts.load('500 26px "DM Sans"')])
        .then(() => { if (!disposed) draw() })
        .catch(() => {})
    }
    return new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.6, 0.65)),
      track(new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    )
  }

  const loader = new THREE.TextureLoader()
  const panels = PANELS.map((cfg) => {
    const mat = track(new THREE.MeshBasicMaterial({ color: 0x181816 }))
    const plane = track(new THREE.PlaneGeometry(PANEL_W, PANEL_H))
    const mesh = new THREE.Mesh(plane, mat)
    loader.load(cfg.img, (tex) => {
      if (disposed) { tex.dispose(); return }
      tex.anisotropy = 4
      toDispose.push(tex)
      mat.map = tex
      mat.color.set(0xf4f0e8)
      mat.needsUpdate = true
    })
    const edge = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(plane)),
      track(new THREE.LineBasicMaterial({ color: 0xf1ece0, transparent: true, opacity: 0.3 }))
    )
    edge.position.z = 0.04
    const chip = makeChip(cfg.chip)
    chip.position.set(cfg.chipRight ? 3 : -3, -2.15, 1.1)
    const group = new THREE.Group()
    group.add(mesh, edge, chip)
    group.position.set(cfg.x, PANEL_Y, PANEL_Z)
    group.rotation.y = cfg.ry
    group.userData = { x: cfg.x, ry: cfg.ry, chip }
    scene.add(group)
    return group
  })

  // ── input / sizing ──
  let mx = 0
  let my = 0
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return // touch must never nudge the camera
    mx = e.clientX / window.innerWidth - 0.5
    my = e.clientY / window.innerHeight - 0.5
  }
  window.addEventListener('pointermove', onMove)

  const size = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    camera.aspect = window.innerWidth / window.innerHeight
    camera.fov = wide() ? 50 : 68
    camera.updateProjectionMatrix()
    const s = wide() ? 1.12 : 0.88
    panels.forEach((g) => {
      g.scale.setScalar(s)
      g.position.x = g.userData.x + (wide() ? 4.3 : 0) // desktop: screens sit in the right half
    })
  }
  let lastW = 0
  let lastH = 0
  const onResize = () => {
    // ignore the small height changes caused by the mobile URL bar sliding away
    if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 140) return
    lastW = window.innerWidth
    lastH = window.innerHeight
    size()
  }
  window.addEventListener('resize', onResize)
  onResize()

  // ── per-frame ──
  const t0 = performance.now()
  let smooth = 0
  let hy = 0
  const frame = () => {
    try {
      const t = (performance.now() - t0) / 1000
      smooth += (getProgress() - smooth) * (reduce ? 1 : 0.06)
      const intro = reduce ? 0 : Math.min(t * 1.6, 9) * (1 - Math.min(smooth * 40, 1))
      const head = Math.min(N - 1, 14 + intro + smooth * (N - 15))
      const hi = Math.floor(head)
      const hx = head * SPACING
      hy += (candles[hi].y - hy) * 0.06

      camera.position.set(hx + 1.8 + mx * 1.2, hy + 3.6 - my * 0.8, 14)
      camera.lookAt(hx - 4.7 + mx * 1.5, hy * 0.6 + (wide() ? 2.2 : 3), 0)

      for (let i = 0; i < N; i++) {
        const cd = candles[i]
        cd.a.visible = cd.r.visible = i <= head + 1 && i > head - 45 // cull what the camera can't see
        let k = smoothstep(Math.min(Math.max(head - i, 0), 1))
        if (i === hi && !reduce) k *= 1 + Math.sin(t * 9) * 0.06 // the live candle breathes
        cd.a.scale.y = cd.r.scale.y = Math.max(k, 0.001)
      }
      panels.forEach((g, j) => {
        g.visible = Math.abs(g.position.x - hx) < 40
        g.position.y = PANEL_Y + (reduce ? 0 : Math.sin(t * 0.8 + j * 2) * 0.12)
        g.userData.chip.position.y = -2.15 + (reduce ? 0 : Math.sin(t * 1.2 + j) * 0.12)
        g.userData.chip.position.z = 1.1 + (reduce ? 0 : Math.sin(t * 0.7 + j) * 0.15)
        g.rotation.y = g.userData.ry + mx * 0.18
        g.rotation.x = -my * 0.1
      })
      priceLine.scale.x = 34
      priceLine.position.set(hx - 17, candles[hi].y, 0.3)
      floor.position.x = hx
      grid.position.x = Math.round(hx / 2) * 2 // snap to the grid cell so the lines never swim

      renderer.render(scene, camera)
      onFrame(smooth)
    } catch (e) {
      if (onError) onError(e)
      onFrame(getProgress()) // never let a scene error freeze the text
    }
  }
  renderer.setAnimationLoop(frame)

  return {
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', onResize)
      toDispose.forEach((o) => o.dispose && o.dispose())
      renderer.dispose()
    },
  }
}
