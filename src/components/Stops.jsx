
import { Fragment } from 'react'
import { LINKS, CONTACT } from '../config.js'
import { STOPS, MARKETS, EDGE_STAT, EDGE_NOTE, RISK_NOTE } from '../content.js'
import { InstagramIcon, TelegramIcon, WhatsAppIcon, YouTubeIcon } from './Icons.jsx'

// Splits a headline into per-word spans so each word can rise in with a stagger.
function Words({ parts }) {
  let n = 0
  return parts.map(([text, italic], i) => {
    const inner = text
      .split(/(\s+)/)
      .filter((w) => w !== '')
      .map((w, j) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <span className="w" key={j} style={{ transitionDelay: `${n++ * 60}ms` }}>
            {w}
          </span>
        )
      )
    return italic ? <em key={i}>{inner}</em> : <Fragment key={i}>{inner}</Fragment>
  })
}

export default function Stops({ stopRefs, numRef, onWatchReplay }) {
  return (
    <>
      {STOPS.map((s, i) => {
        const setRef = (el) => { stopRefs.current[i] = el }
        const Heading = i === 0 ? 'h1' : 'h2'

        return (
          <section className="st" ref={setRef} key={s.id} aria-label={s.id}>
            <div className="in">
              {s.id === 'edge' && (
                <div className="big">
                  <span ref={numRef}>0</span>%<small>{EDGE_STAT.label}</small>
                </div>
              )}

              <Heading className={s.id === 'edge' ? 'sub' : undefined}>
                <Words parts={s.title} />
              </Heading>

              {s.text && <p>{s.text}</p>}
              {s.id === 'edge' && <p className="note">{EDGE_NOTE}</p>}

              {s.id === 'start' && (
                <div className="row">
                  <a className="btn" href={LINKS.register}>Start free</a>
                  <button className="btn g" type="button" onClick={onWatchReplay}>
                    Watch a replay
                  </button>
                </div>
              )}

              {s.id === 'begin' && (
                <>
                  <div className="chips">
                    {MARKETS.map((m) => <span key={m}>{m}</span>)}
                  </div>

                  <div className="row">
                    <a className="btn" href={LINKS.register}>Start free</a>
                    <a className="btn g" href={LINKS.login}>Log in</a>
                  </div>

                  <div className="soc">
                    <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp support">
                      <WhatsAppIcon />
                    </a>

                    {LINKS.youtube && (
                      <a href={LINKS.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                        <YouTubeIcon />
                      </a>
                    )}

                    <a href={LINKS.telegram} target="_blank" rel="noopener noreferrer" aria-label="Telegram">
                      <TelegramIcon />
                    </a>

                    <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                      <InstagramIcon />
                    </a>
                  </div>

                  <p className="ct">
                    {CONTACT.email} · {CONTACT.phone} ·{' '}
                    <a href={LINKS.privacy}>Privacy Policy</a>
                  </p>

                  <p className="note">{RISK_NOTE}</p>
                </>
              )}
            </div>
          </section>
        )
      })}
    </>
  )
}
