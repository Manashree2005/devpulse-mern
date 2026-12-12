import { useCallback, useEffect, useState } from 'react'
import { Activity, AlertTriangle, ArrowLeft, Check, ChevronDown, Clock3, FileText, MessageSquareText, Send, ShieldAlert } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'
import Topbar from '../components/Topbar'

const statuses = ['Investigating', 'Identified', 'Monitoring', 'Resolved']
const errorMessage = (error) => error.response?.data?.message || 'Unable to complete this request.'

function formatDate(date) {
  if (!date) return '—'
  return new Date(date).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function IncidentDetail() {
  const { id } = useParams()
  const [incident, setIncident] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [rootCause, setRootCause] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [timelineError, setTimelineError] = useState('')
  const [detailsError, setDetailsError] = useState('')
  const [notice, setNotice] = useState('')

  const loadIncident = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get(`/incidents/${id}`)
      const current = data.data.incident
      setIncident(current)
      setRootCause(current.postmortem?.rootCause || '')
      setStatus(current.status)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [id])

  // The API request synchronizes this view with server-side incident data.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { loadIncident() }, [loadIncident])

  const postUpdate = async (event) => {
    event.preventDefault()
    if (!message.trim()) return
    setSaving(true)
    setTimelineError('')
    setNotice('')
    try {
      const { data } = await api.post(`/incidents/${id}/timeline`, { message: message.trim() })
      setIncident(data.data.incident)
      setMessage('')
      setNotice('Timeline update posted.')
    } catch (requestError) {
      setTimelineError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const saveDetails = async (event) => {
    event.preventDefault()
    setSaving(true)
    setDetailsError('')
    setNotice('')
    try {
      const { data } = await api.patch(`/incidents/${id}`, {
        status,
        postmortem: { ...incident.postmortem, rootCause },
      })
      setIncident(data.data.incident)
      setNotice('Incident details saved.')
    } catch (requestError) {
      setDetailsError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="screen-loader"><span className="spinner" />Loading incident…</div>
  if (error || !incident) {
    return <main className="app-shell"><div className="detail-error"><div className="empty-icon"><ShieldAlert size={22} /></div><h2>We couldn’t load this incident</h2><p>{error || 'Incident not found.'}</p><Link className="button button-secondary" to="/dashboard"><ArrowLeft size={16} />Back to dashboard</Link></div></main>
  }

  const timeline = [...(incident.timeline || [])].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

  return (
    <div className="app-shell">
      <Topbar backLink />
      <main className="detail-main">
        <div className="breadcrumb"><Link to="/dashboard">Incidents</Link><span>/</span><span>{incident.title}</span></div>
        <section className="detail-heading">
          <div className="detail-title-wrap"><span className={`severity-mark large ${incident.severity?.toLowerCase()}`}><AlertTriangle size={20} /></span><div><div className="detail-overline"><span className={`severity-badge ${incident.severity?.toLowerCase()}`}>{incident.severity}</span><span className={`status-badge ${incident.status?.toLowerCase()}`}>{incident.status}</span></div><h1>{incident.title}</h1><p>{incident.service || 'Unassigned service'} <i /> Opened {formatDate(incident.createdAt)}</p></div></div>
        </section>
        {notice && <div className="success-notice"><Check size={15} />{notice}</div>}
        <div className="detail-grid">
          <div className="detail-primary">
            <section className="detail-card description-card"><div className="card-title"><span className="kpi-icon kpi-violet"><FileText size={17} /></span><div><h2>Incident overview</h2><p>What the team is responding to.</p></div></div><p className="incident-description">{incident.description}</p></section>

            <section className="detail-card">
              <div className="card-title"><span className="kpi-icon kpi-blue"><Activity size={17} /></span><div><h2>Response timeline</h2><p>{timeline.length} {timeline.length === 1 ? 'update' : 'updates'} from the team</p></div></div>
              {timeline.length ? <div className="timeline">{timeline.map((item, index) => <article className="timeline-entry" key={item._id || `${item.createdAt}-${index}`}><span className={`timeline-dot ${index === timeline.length - 1 ? 'latest' : ''}`} /><div className="timeline-entry-head"><strong>{item.author?.name || 'Team member'}</strong><time>{formatDate(item.createdAt)}</time></div><p>{item.message}</p></article>)}</div> : <div className="timeline-empty">No updates yet. Post an update to keep everyone in sync.</div>}
              <form className="timeline-form" onSubmit={postUpdate}><label className="field"><span>Add an update</span><textarea maxLength={2000} onChange={(event) => setMessage(event.target.value)} placeholder="Share an investigation finding, mitigation, or next step…" required rows="3" value={message} /></label>{timelineError && <div className="form-error" role="alert">{timelineError}</div>}<div className="timeline-submit"><span><MessageSquareText size={14} />Visible to everyone on this incident</span><button className="button button-primary" disabled={saving || !message.trim()} type="submit"><Send size={15} />Post update</button></div></form>
            </section>

            <section className="detail-card postmortem-card"><div className="card-title"><span className="kpi-icon kpi-amber"><FileText size={17} /></span><div><h2>Post-mortem</h2><p>Capture what happened and what you learned.</p></div></div><form className="postmortem-form" onSubmit={saveDetails}><label className="field"><span>Root cause</span><textarea maxLength={10000} onChange={(event) => setRootCause(event.target.value)} placeholder="What caused this incident?" rows="4" value={rootCause} /></label>{detailsError && <div className="form-error" role="alert">{detailsError}</div>}<div className="postmortem-actions"><span>Document the why, not just the fix.</span><button className="button button-secondary" disabled={saving} type="submit">Save post-mortem</button></div></form></section>
          </div>

          <aside className="detail-sidebar">
            <section className="detail-card status-card"><div className="card-title"><span className="kpi-icon kpi-amber"><Clock3 size={17} /></span><div><h2>Incident status</h2><p>Keep responders aligned.</p></div></div><form onSubmit={saveDetails}><label className="field"><span>Current status</span><span className="select-wrap"><select onChange={(event) => setStatus(event.target.value)} value={status}>{statuses.map((value) => <option key={value}>{value}</option>)}</select><ChevronDown size={15} /></span></label>{incident.resolvedAt && <p className="resolved-time"><Check size={14} />Resolved {formatDate(incident.resolvedAt)}</p>}<button className="button button-primary full-button" disabled={saving || status === incident.status} type="submit">Update status</button>{detailsError && <div className="form-error" role="alert">{detailsError}</div>}</form></section>
            <section className="detail-card facts-card"><div className="card-title"><span className="kpi-icon kpi-green"><Check size={17} /></span><div><h2>Incident facts</h2><p>Key response details.</p></div></div><dl><div><dt>Severity</dt><dd><span className={`severity-badge ${incident.severity?.toLowerCase()}`}>{incident.severity}</span></dd></div><div><dt>Service</dt><dd>{incident.service || 'Not specified'}</dd></div><div><dt>Reported by</dt><dd>{incident.createdBy?.name || 'Team member'}</dd></div><div><dt>Last updated</dt><dd>{formatDate(incident.updatedAt)}</dd></div>{incident.resolvedAt && <div><dt>Resolved at</dt><dd>{formatDate(incident.resolvedAt)}</dd></div>}</dl></section>
          </aside>
        </div>
      </main>
    </div>
  )
}
