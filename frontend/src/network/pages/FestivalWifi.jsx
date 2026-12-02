import { useState } from 'react'
import { Link } from 'react-router-dom'
import { reception, rounds } from '../festivalWifi.js'
import './FestivalWifi.css'

const icons = ['🎟️', '🎤', '🎥']
const position = point => ({ left: `${point.x * 10}%`, top: `${point.y / 7 * 100}%` })

function Signal({ bars }) {
  return <span className="festival-bars" aria-hidden="true">
    {[1, 2, 3].map(n => <i key={n} data-lit={n <= bars} />)}
  </span>
}

function VenueMap({ round, installed, bars, place, locked }) {
  const { wall } = round
  return <div className="festival-map" role="group" aria-label={`${round.venue} installation map`}>
    {wall && <div className="festival-wall" aria-hidden="true" style={{
      left: `${wall.x * 10}%`, top: `${wall.top / 7 * 100}%`, height: `${(wall.bottom - wall.top) / 7 * 100}%`,
    }} />}
    {round.booths.map((booth, i) => <div key={booth.name} className="festival-booth" style={position(booth)}
      aria-label={`${booth.name}, ${bars[i]} bars`} role="img" title={booth.name}>
      <span aria-hidden="true">{icons[i]}</span><Signal bars={bars[i]} />
    </div>)}
    {round.mounts.map(mount => {
      const active = installed.includes(mount.label)
      return <button key={mount.label} className="festival-mount" type="button" style={position(mount)}
        aria-label={`Mount ${mount.label}`} aria-pressed={active} disabled={locked}
        onClick={() => place(mount.label)}>{mount.label}</button>
    })}
  </div>
}

export default function FestivalWifi() {
  const [index, setIndex] = useState(0)
  const [installed, setInstalled] = useState([])
  const [hint, setHint] = useState(0)
  const [notice, setNotice] = useState('')
  const [passed, setPassed] = useState(false)
  const round = rounds[index]

  function openRound(next) {
    if (!rounds[next]?.carryOver) setInstalled([])
    setIndex(next)
    setHint(0)
    setNotice('')
    setPassed(false)
  }
  if (!round) return <section className="wrap page festival-end">
    <Link className="back" to="/network/1">← Network briefing</Link>
    <div className="panel festival-finish"><Signal bars={3} /><p className="eyebrow">Broadcast complete</p>
      <h1>The festival is live.</h1><p>The ticket desk is checking in guests, the microphone is live and the camera is streaming the final song.</p>
      <div className="actions"><Link className="button primary" to="/feedback">Continue to feedback</Link>
        <button className="button secondary" onClick={() => openRound(0)}>Play again</button></div>
    </div>
  </section>

  const bars = reception(round, installed)
  const ready = bars.filter(value => value >= 2).length

  function place(label) {
    if (passed) return
    setNotice('')
    if (installed.includes(label)) setInstalled(installed.filter(item => item !== label))
    else if (round.units === 1) setInstalled([label])
    else if (installed.length < round.units) setInstalled([...installed, label])
    else setNotice('Both units are installed. Tap a lit mount to pick up its unit, then tap the new spot.')
  }
  function testBroadcast() {
    if (ready === round.booths.length) {
      setPassed(true)
      setNotice(round.lesson)
    } else {
      const weak = round.booths.filter((_, i) => bars[i] < 2).map(booth => booth.name)
      setNotice(`Still below two bars: ${weak.join(', ')}. Try another mount and watch the readings.`)
    }
  }
  return <section className="wrap page festival-game" aria-labelledby="festival-title">
    <Link className="back" to="/network/1">← Network briefing</Link>
    <div className="page-heading"><div><p className="eyebrow warm">Network installation · 5–6 min</p>
      <h1 id="festival-title">Festival Wi-Fi.</h1>
      <p className="intro">You’re setting up Wi-Fi for the school festival. Get every booth to at least two signal bars to go live.</p>
    </div></div>
    <div className="festival-layout">
      <section className="panel festival-board" aria-label="Venue floor plan">
        <header className="board-header"><h2>{round.venue}</h2><span>{installed.length} / {round.units} Wi-Fi {round.units === 1 ? 'unit' : 'units'} installed</span></header>
        <VenueMap round={round} installed={installed} bars={bars} place={place} locked={passed} />
        <div className="festival-legend"><span><i className="festival-key-mount" /> Powered mount</span>
          <span><i className="festival-key-active" /> Installed unit</span>
          {round.wall && <span><i className="festival-key-wall" /> Thick wall</span>}
        </div>
      </section>
      <section className="panel festival-console" aria-label="Broadcast control">
        <p className="eyebrow warm">Setup {index + 1} of {rounds.length}</p>
        <h2>{round.title}</h2><p>{round.brief}</p>
        <p className="festival-help">{round.units === 1 ? 'Tap a letter to install the unit there. Tap another to move it.' : 'Tap an empty mount to install a unit. Tap an installed unit to pick it up.'}</p>
        <ul className="festival-readings" aria-label="Live signal readings">
          {round.booths.map((booth, i) => <li key={booth.name}><span><span aria-hidden="true">{icons[i]}</span> {booth.name}</span>
            <span><Signal bars={bars[i]} />{bars[i]}/3</span></li>)}
        </ul>
        <div className="festival-state" role="status" aria-atomic="true">
          <strong>{passed ? 'On air' : `${ready} of 3 booths ready`}</strong>
          {notice && <p>{notice}</p>}
        </div>
        <div className="actions">{passed
          ? <button className="button primary" onClick={() => openRound(index + 1)}>{index === rounds.length - 1 ? 'Finish festival' : 'Next setup'}</button>
          : <><button className="button primary" onClick={testBroadcast} disabled={!installed.length}>Test broadcast</button>
            <button className="button secondary" aria-expanded={hint > 0} onClick={() => setHint((hint + 1) % (round.hints.length + 1))}>
              {['Show hint', 'Show next hint', 'Hide hints'][hint]}</button></>}
        </div>
        {hint > 0 && !passed && <p className="festival-hint" role="status">{round.hints[hint - 1]}</p>}
      </section>
    </div>
  </section>
}
