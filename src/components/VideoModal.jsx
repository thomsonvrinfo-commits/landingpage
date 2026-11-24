import { useEffect, useRef } from 'react'

export default function VideoModal({ open, onClose }) {
  const videoRef = useRef(null)
  const closeRef = useRef(null)
  const rootRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!open) {
      video?.pause()
      return undefined
    }
    const root = document.documentElement
    const prevOverflow = root.style.overflow
    root.style.overflow = 'hidden'
    closeRef.current?.focus()
    if (video) {
      video.muted = true
      video.currentTime = 0
      const played = video.play()
      if (played && played.catch) played.catch(() => {})
    }
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !rootRef.current) return
      // keep keyboard focus inside the dialog while it is open
      const items = [...rootRef.current.querySelectorAll('button, video[controls]')]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      root.style.overflow = prevOverflow
    }
  }, [open, onClose])

  return (
    <div
      ref={rootRef}
      className={`vm${open ? ' on' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="SynthEdge replay demo"
      aria-hidden={!open}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <figure>
        <video
          ref={videoRef}
          src="/media/replay-demo.mp4"
          poster="/media/replay-poster.jpg"
          controls
          muted
          playsInline
          preload="none"
        />
        <figcaption>
          <span>SynthEdge replay demo</span>
          <button ref={closeRef} type="button" onClick={onClose}>Close ✕</button>
        </figcaption>
      </figure>
    </div>
  )
}
