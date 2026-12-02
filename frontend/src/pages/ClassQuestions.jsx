import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { createClassBox, getClassBox, publishClassAnswer, submitClassQuestion } from '../api/client.js'
import './classQuestions.css'

const root = '/class-questions'

function boxError(error) {
  if (error.status === 403) return 'Open the full private teacher link for this class.'
  if (error.status === 404) return 'Class not found. Check the code with your teacher.'
  if (error.status === 409) return 'This question has already been answered. Refresh the inbox to see the answer.'
  return 'Could not reach the question box. Please try again.'
}

export function ClassBoxes() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function create(event) {
    event.preventDefault()
    if (busy || !name.trim()) return
    setBusy(true)
    setError('')
    try {
      const box = await createClassBox(name.trim())
      navigate(`${root}/${box.code}/teacher#${box.token}`)
    } catch (failure) { setError(boxError(failure)) }
    finally { setBusy(false) }
  }
  return <section className="wrap page qa" aria-labelledby="qa-home">
    <header className="page-heading"><div><p className="eyebrow warm">Class Q&amp;A</p>
      <h1 id="qa-home">Ask your class.</h1><p className="intro">Ask a question anonymously and find answers from your teacher.</p></div></header>
    <div className="qa-grid">
      <form className="panel qa-card" onSubmit={event => { event.preventDefault(); navigate(root + '/' + code.trim().toUpperCase()) }}>
        <h2>Join your class</h2><p>Enter the code your teacher shared with you.</p>
        <label>Class code<input value={code} onChange={event => setCode(event.target.value.trim().toUpperCase())}
          required maxLength={10} pattern="[0-9A-F]{10}" title="Enter the 10-character class code." placeholder="10-character code" spellCheck={false} /></label>
        <button className="button primary" disabled={!/^[A-F0-9]{10}$/.test(code)}>Join class</button>
      </form>
      <form className="panel qa-card" onSubmit={create}>
        <h2>Create a question box</h2><p>For teachers. Set up a class, then share the student link.</p>
        <label>Class name<input value={name} onChange={event => setName(event.target.value)} required maxLength={80} placeholder="e.g. Networks · Group A" /></label>
        {error && <p role="alert">{error}</p>}
        <button className="button secondary" disabled={busy || !name.trim()}>{busy ? 'Creating…' : 'Create class'}</button>
      </form>
    </div>
  </section>
}

function ShareLink({ label, url }) {
  const input = useRef(null)
  const [message, setMessage] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(url); setMessage('Copied.') }
    catch { input.current.focus(); input.current.select(); setMessage('Link selected. Copy it from the field.') }
  }
  return <div className="qa-share"><label>{label}<input ref={input} readOnly value={url} onFocus={event => event.target.select()} /></label>
    <button className="button secondary" type="button" onClick={copy} aria-label={'Copy ' + label.toLowerCase()}>Copy</button>
    {message && <small role="status">{message}</small>}
  </div>
}

function WriteMessage({ answer = false, onSave }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (busy || !text.trim()) return
    setBusy(true)
    setResult('')
    try {
      await onSave(text.trim())
      setText('')
      setResult(answer ? 'Answer published.' : 'Question sent. Your teacher can now read it.')
    } catch (failure) { setResult(boxError(failure)) }
    finally { setBusy(false) }
  }
  return <form onSubmit={submit}>
    <label>{answer ? 'Your answer' : 'Your question'}<textarea value={text} onChange={event => { setText(event.target.value); setResult('') }}
      disabled={busy} maxLength={answer ? 2000 : 500} rows={3} required /></label>
    <button className={'button ' + (answer ? 'secondary' : 'primary')} disabled={busy || !text.trim()}>
      {busy ? 'Sending…' : answer ? 'Publish answer' : 'Send anonymously'}
    </button>
    <p role="status">{result}</p>
  </form>
}

function Box({ code, teacher, token }) {
  const [box, setBox] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [published, setPublished] = useState('')
  const studentUrl = window.location.origin + root + '/' + encodeURIComponent(code)

  useEffect(() => {
    if (teacher && !token) {
      setError('Open the full private teacher link for this class.')
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError('')
    getClassBox(code, token, controller.signal).then(data => {
      if (!controller.signal.aborted) setBox(data)
    }).catch(failure => {
      if (!controller.signal.aborted) setError(boxError(failure))
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [code, token, teacher, refresh])

  async function publish(id, answer) {
    await publishClassAnswer(code, token, id, answer)
    setPublished('Answer published to the class Q&A.')
    setRefresh(n => n + 1)
  }
  const pending = box?.questions.filter(question => question.answer === null) ?? []
  const answered = box?.questions.filter(question => question.answer !== null) ?? []
  return <section className="wrap page qa" aria-labelledby="qa-title">
    <Link className="back" to={root}>← Class Q&amp;A</Link>
    <header className="page-heading"><div><p className="eyebrow warm">{teacher ? 'Teacher inbox' : 'Class question box'}</p>
      <h1 id="qa-title">{box?.name || 'Class Q&A'}</h1></div>
      <button className="button secondary" disabled={loading} onClick={() => setRefresh(n => n + 1)}>{loading ? 'Loading…' : 'Refresh'}</button>
    </header>
    {error && <p className="qa-error" role="alert">{error}</p>}
    {box && <div className="qa-grid">
      <div className="qa-column">
        {teacher ? <>
          <section className="panel qa-card"><h2>Share with students</h2>
            <p>Class code <strong className="qa-code">{code}</strong></p><ShareLink label="Student link" url={studentUrl} />
            <details><summary>Save your private teacher link</summary><p>Bookmark this link to return. Anyone holding it can read and answer pending questions.</p>
              <ShareLink label="Private teacher link" url={studentUrl + '/teacher#' + token} /></details>
          </section>
          <section className="panel qa-card"><h2>Pending questions ({pending.length})</h2>
            <p role="status">{published}</p>
            {pending.length === 0 && <p>Your inbox is empty. Refresh after students send their questions.</p>}
            {pending.map(question => <details className="qa-item" key={question.id}><summary>{question.text}</summary>
              <WriteMessage answer onSave={answer => publish(question.id, answer)} /></details>)}
          </section>
        </> : <section className="panel qa-card"><h2>Ask anonymously</h2>
          <p>Leave out names and personal details. Your teacher can select your question and publish it with an answer.</p>
          <WriteMessage onSave={text => submitClassQuestion(code, text)} />
        </section>}
      </div>
      <section className="panel qa-card"><h2>Class answers ({answered.length})</h2>
        {answered.length === 0 && <p>Your teacher’s published answers will appear here.</p>}
        {answered.map(question => <article className="qa-item" key={question.id}><h3>{question.text}</h3><p>{question.answer}</p></article>)}
      </section>
    </div>}
  </section>
}

export function ClassBoxPage({ teacher = false }) {
  const { code } = useParams()
  const { hash } = useLocation()
  const token = teacher ? hash.slice(1) : ''
  return <Box key={code + '/' + teacher + '/' + token} code={code.toUpperCase()} teacher={teacher} token={token} />
}
