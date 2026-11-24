import { LINKS } from '../config.js'

export default function Nav() {
  return (
    <nav>
      <a className="logo" href="/" aria-label="SynthEdge home">
        <img src="/logo-96.png" alt="" width="30" height="30" />
        SynthEdge
      </a>
      <div className="nv">
        <a className="btn g" href={LINKS.login} target="_blank" rel="noopener noreferrer">Log in</a>
        <a className="btn" href={LINKS.register} target="_blank" rel="noopener noreferrer">Start free</a>
      </div>
    </nav>
  )
}
