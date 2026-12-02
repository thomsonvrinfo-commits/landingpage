import { useCallback, useEffect, useRef, useState } from 'react'
import Nav from './components/Nav.jsx'
import Stops from './components/Stops.jsx'
import VideoModal from './components/VideoModal.jsx'
import { STOPS, EDGE_STAT } from './content.js'
import { createScene } from './scene/createScene.js'
import { clamp01 } from './lib/clamp.js'
import { captureReferral } from './lib/referral.js'

const STOP_COUNT = STOPS.length // 5 stops = 4 swipes

export default function App() {
  const canvasRef = useRef(null)
  const spacerRef = useRef(null)
  const stopRefs = useRef([])
  const dotRefs = useRef([])
  const numRef = useRef(null)
  const hintRef = useRef(null)
  const lastFocus = useRef(null)
  const [videoOpen, setVideoOpen] = useState(false)

  // Scroll progress 0..1 across the 5 snap screens (independent of the mobile URL-bar height)
  const getProgress = useCallback(() => {
    const unit = spacerRef.current?.firstElementChild?.offsetHeight || window.innerHeight
    return clamp01(window.scrollY / Math.max(1, (STOP_COUNT - 1) * unit))
  }, [])

  const goTo = useCallback((i) => {
    const unit = spacerRef.current?.firstElementChild?.offsetHeight || window.innerHeight
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: i * unit, behavior: reduce ? 'auto' : 'smooth' })
  }, [])

  // Called every frame with the smoothed progress – updates the text stops directly (no React re-render)
  const onFrame = useCallback((p) => {
    const fade = window.innerWidth >= 700 ? 0.03 : 0.055
    let active = 0
    STOPS.forEach((s, k) => {
      const el = stopRefs.current[k]
      if (!el) return
      const o = clamp01((p - s.a) / fade) * clamp01((s.b - p) / fade)
      el.style.opacity = o
      el.style.transform = `translateY(${(1 - o) * 24}px)`
      const on = o > 0.5
      el.classList.toggle('on', on)
      // stops that are faded out must not be reachable by keyboard or screen readers
      if (on === el.hasAttribute('inert')) el.toggleAttribute('inert', !on)
      if (on) active = k
    })
    dotRefs.current.forEach((d, j) => d && d.classList.toggle('on', j === active))
    if (numRef.current) {
      numRef.current.textContent = Math.round(clamp01((p - 0.6) / 0.15) * EDGE_STAT.value)
    }
    if (hintRef.current) hintRef.current.style.opacity = p < 0.02 ? 1 : 0
  }, [])

  useEffect(() => {
    const scene = createScene(canvasRef.current, { getProgress, onFrame })
    let raf
    if (!scene) {
      // No WebGL: keep the text, buttons and scrolling working without the 3D scene
      canvasRef.current.style.display = 'none'
      const loop = () => { onFrame(getProgress()); raf = requestAnimationFrame(loop) }
      loop()
    }
    return () => {
      cancelAnimationFrame(raf)
      scene?.dispose()
    }
  }, [getProgress, onFrame])

  const openVideo = useCallback(() => {
    lastFocus.current = document.activeElement
    setVideoOpen(true)
  }, [])
  const closeVideo = useCallback(() => {
    setVideoOpen(false)
    lastFocus.current?.focus?.()
  }, [])

  useEffect(() => {
    captureReferral(window)
  }, [])

  return (
    <>
      <canvas id="gl" ref={canvasRef} aria-hidden="true" />
      <div className="scrim" />
      <Nav />
      <main>
        <Stops stopRefs={stopRefs} numRef={numRef} onWatchReplay={openVideo} />
      </main>
      <div className="dots">
        {STOPS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Go to section ${i + 1}`}
            ref={(el) => { dotRefs.current[i] = el }}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
      <div className="hint" ref={hintRef}>Scroll to explore</div>
      <div id="sp" ref={spacerRef} aria-hidden="true">
        {STOPS.map((s) => <div className="sn" key={s.id} />)}
      </div>
      <VideoModal open={videoOpen} onClose={closeVideo} />
    </>
  )
}
