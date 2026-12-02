import { useReducer, useState } from 'react'
import { Link } from 'react-router-dom'
import { hintsFor, jobs, newGame, outlets, play, ports } from '../outletGame.js'
import './OutletChallenge.css'

function Jack() {
  return <span className="outlet-jack" aria-hidden="true" />
}

function Walkthrough({ onStart }) {
  return <section className="panel outlet-guide">
    <h2>Follow one cable</h2>
    <p>A wall outlet is the socket beside a desk. Its cable runs inside the wall to a row of labelled sockets in the cabinet, called a patch panel.</p>
    <ol className="outlet-example" aria-label="Example connection">
      <li><span>Wall outlet</span><strong><Jack /> B2</strong></li>
      <li><span>Patch panel</span><strong><Jack /> B2</strong></li>
      <li><span>Switch</span><strong><Jack /> Port 3</strong></li>
    </ol>
    <p>In this example, both ends of the hidden cable say <b>B2</b>. A short cable called a patch cord joins panel socket <b>B2</b> to free switch port <b>3</b>. The switch connects the computer to the network.</p>
    <button className="button primary" onClick={onStart}>Start first job</button>
  </section>
}

function RackRow({ title, labels, describe, selected, locked, onPick }) {
  return <fieldset className="outlet-row" disabled={locked}>
    <legend>{title}</legend>
    <div>{labels.map(label => (
      <button key={label} type="button" className="outlet-socket" data-selected={selected === label || undefined}
        onClick={() => onPick(label)}>
        <b>{label}</b><Jack /><small>{describe(label)}</small>
      </button>
    ))}</div>
  </fieldset>
}

function JobBoard({ state, dispatch }) {
  const job = jobs[state.job]
  const connected = state.stage === 'connected'
  const occupiedPort = outlet => ports.find(port => state.connections[port] === outlet)
  const step = state.stage === 'unplug' ? 'Unplug the old panel socket.'
    : state.stage === 'switch' ? 'Choose a free switch port.' : 'Find the matching panel socket.'
  const hints = hintsFor(state)

  function panelLabel(outlet) {
    if (outlet === job.outlet && state.stage === 'switch') return 'Selected'
    const port = occupiedPort(outlet)
    return port ? `To port ${port}` : 'Empty'
  }
  function switchLabel(port) {
    if (port === state.heldPort) return 'Cord held'
    return state.connections[port] ? `In use · ${state.connections[port]}` : 'Free'
  }

  return <div className="outlet-layout">
    <section className="panel outlet-desk">
      <p className="eyebrow warm">Job {state.job + 1} of {jobs.length} · {job.room}</p>
      <h2>{job.title}</h2><p>{job.brief}</p>
      <div className="outlet-plate">
        <small>{job.device} · Wall outlet</small><Jack /><strong>{job.outlet}</strong>
      </div>
      {job.from && <p>Old wall outlet <b>{job.from}</b> → new wall outlet <b>{job.outlet}</b></p>}
    </section>
    <section className="panel outlet-cabinet" aria-label="Network cabinet">
      <div className="board-header"><h2>Network cabinet</h2><span>{Object.keys(state.connections).length} online</span></div>
      <div className="outlet-rack">
        <RackRow title="Patch panel" labels={outlets} describe={panelLabel} locked={connected}
          selected={state.stage === 'switch' || connected ? job.outlet : null}
          onPick={value => dispatch({ type: 'panel', value })} />
        <RackRow title="Switch" labels={ports} describe={switchLabel} locked={connected}
          selected={connected ? occupiedPort(job.outlet) : null}
          onPick={value => dispatch({ type: 'switch', value })} />
      </div>
      <div className="outlet-controls">
        <div role="status" aria-atomic="true">
          <h3>{connected ? `${job.device} is online` : step}</h3>
          <p>{connected ? `Wall ${job.outlet} → Panel ${job.outlet} → Switch port ${occupiedPort(job.outlet)}` : state.feedback}</p>
        </div>
        {connected
          ? <button className="button primary" autoFocus onClick={() => dispatch({ type: 'next' })}>
              {state.job === jobs.length - 1 ? 'Finish challenge' : 'Next job'}
            </button>
          : <>
              <button className="button secondary" disabled={state.clue === hints.length}
                onClick={() => dispatch({ type: 'hint' })}>{['Show hint', 'Show next hint', 'Both hints shown'][state.clue]}</button>
              <div aria-live="polite">{state.clue > 0 && <p className="outlet-clue">{hints[state.clue - 1]}</p>}</div>
            </>}
      </div>
    </section>
  </div>
}

export default function OutletChallenge() {
  const [started, setStarted] = useState(false)
  const [state, dispatch] = useReducer(play, undefined, newGame)
  return <section className="wrap page outlet-game" aria-labelledby="outlet-title">
    <Link className="back" to="/network/1">← Network briefing</Link>
    <div className="page-heading"><div>
      <p className="eyebrow warm">Network installation · Bonus challenge</p>
      <h1 id="outlet-title">Match the network outlet.</h1>
      <p className="intro">Get the school’s devices online, one desk at a time. Allow about 5–6 minutes.</p>
    </div></div>
    {!started ? <Walkthrough onStart={() => setStarted(true)} />
      : state.stage === 'done' ? <section className="panel outlet-guide">
          <h2>All three devices are online.</h2>
          <p>You moved the teacher to a new outlet and kept the library connected. Here are the connections you installed.</p>
          <ul className="outlet-summary">{[jobs[3], jobs[1], jobs[2]].map(job => (
            <li key={job.outlet}><strong>{job.device}</strong><span>Wall {job.outlet} → Panel {job.outlet} → Switch {ports.find(port => state.connections[port] === job.outlet)}</span></li>
          ))}</ul>
          <div className="actions"><Link className="button primary" to="/feedback">Continue to feedback</Link>
            <button className="button secondary" onClick={() => { dispatch({ type: 'restart' }); setStarted(false) }}>Play again</button></div>
        </section>
      : <JobBoard state={state} dispatch={dispatch} />}
  </section>
}
