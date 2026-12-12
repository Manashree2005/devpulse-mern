import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ArrowUpRight, Check, ChevronDown, CirclePlus, Clock3, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import Topbar from '../components/Topbar'

const severities = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4']
const statuses = ['Investigating', 'Identified', 'Monitoring', 'Resolved']
const errorMessage = (error) => error.response?.data?.message || 'Unable to complete this request.'

function formatRelative(date) {
  if (!date) return 'Just now'
  const elapsed = Math.max(0, Date.now() - new Date(date).getTime())
  const minutes = Math.floor(elapsed / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function CreateIncidentModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', service: '', severity: 'SEV-3' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const { data } = await api.post('/incidents', form)
      onCreated(data.data.incident)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section aria-labelledby="create-title" aria-modal="true" className="modal-card" role="dialog">
        <div className="modal-heading">
          <div><span className="section-kicker">INCIDENT INTAKE</span><h2 id="create-title">Create an incident</h2><p>Get the right people focused on the issue.</p></div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button"><X size={19} /></button>
        </div>
        <form className="modal-form" onSubmit={submit}>
          <label className="field"><span>Incident title</span><input autoFocus maxLength={200} name="title" onChange={change} placeholder="e.g. API latency elevated" required value={form.title} /></label>
          <label className="field"><span>Description</span><textarea maxLength={10000} name="description" onChange={change} placeholder="What are you observing?" required rows="3" value={form.description} /></label>
          <div className="form-grid">
            <label className="field"><span>Service</span><input maxLength={200} name="service" onChange={change} placeholder="e.g. Payments API" value={form.service} /></label>
            <label className="field"><span>Severity</span><select name="severity" onChange={change} value={form.severity}>{severities.map((severity) => <option key={severity}>{severity}</option>)}</select></label>
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="modal-actions"><button className="button button-quiet" onClick={onClose} type="button">Cancel</button><button className="button button-primary" disabled={saving} type="submit"><CirclePlus size={16} />{saving ? 'Creating…' : 'Create incident'}</button></div>
        </form>
      </section>
    </div>
  )
}

export default function Dashboard() {
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('All severities')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [showCreate, setShowCreate] = useState(false)

  const loadIncidents = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get('/incidents')
      setIncidents(data.data.incidents)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  // The API request synchronizes this view with server-side incident data.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { loadIncidents() }, [loadIncidents])

  const activeCount = incidents.filter((incident) => incident.status !== 'Resolved').length
  const resolvedCount = incidents.filter((incident) => incident.status === 'Resolved').length
  const filteredIncidents = useMemo(() => {
    const query = search.trim().toLowerCase()
    return incidents.filter((incident) => {
      const matchesSeverity = severityFilter === 'All severities' || incident.severity === severityFilter
      const matchesStatus = statusFilter === 'All statuses' || incident.status === statusFilter
      const matchesSearch = !query || [incident.title, incident.description, incident.service]
        .some((value) => value?.toLowerCase().includes(query))
      return matchesSeverity && matchesStatus && matchesSearch
    })
  }, [incidents, search, severityFilter, statusFilter])

  return (
    <div className="app-shell">
      <Topbar />

      <main className="dashboard-main">
        <div className="page-heading">
          <div><span className="section-kicker">OPERATIONS OVERVIEW</span><h1>Incident dashboard</h1><p>Monitor active incidents and keep your response moving.</p></div>
          <button className="button button-primary" onClick={() => setShowCreate(true)} type="button"><CirclePlus size={17} />Create incident</button>
        </div>

        <section aria-label="Incident summary" className="kpi-grid">
          <article className="kpi-card"><div className="kpi-top"><span>Total incidents</span><span className="kpi-icon kpi-violet"><Activity size={18} /></span></div><strong>{loading ? '—' : incidents.length}</strong><small>Across all services</small></article>
          <article className="kpi-card"><div className="kpi-top"><span>Active</span><span className="kpi-icon kpi-amber"><AlertTriangle size={18} /></span></div><strong>{loading ? '—' : activeCount}</strong><small>{activeCount ? 'Needs team attention' : 'No active incidents'}</small></article>
          <article className="kpi-card"><div className="kpi-top"><span>Resolved</span><span className="kpi-icon kpi-green"><Check size={18} /></span></div><strong>{loading ? '—' : resolvedCount}</strong><small>Successfully mitigated</small></article>
        </section>

        <section className="incident-panel">
          <div className="panel-heading"><div><h2>Incidents</h2><p>Track what’s happening across your services.</p></div><span className="result-count">{filteredIncidents.length} {filteredIncidents.length === 1 ? 'incident' : 'incidents'}</span></div>
          <div className="filters">
            <label className="search-field"><Search size={17} /><input aria-label="Search incidents" onChange={(event) => setSearch(event.target.value)} placeholder="Search incidents…" value={search} /><kbd>/</kbd></label>
            <label className="select-filter"><select aria-label="Filter by severity" onChange={(event) => setSeverityFilter(event.target.value)} value={severityFilter}><option>All severities</option>{severities.map((severity) => <option key={severity}>{severity}</option>)}</select><ChevronDown size={15} /></label>
            <label className="select-filter"><select aria-label="Filter by status" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}><option>All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select><ChevronDown size={15} /></label>
          </div>
          {error && <div className="inline-error" role="alert">{error}<button onClick={loadIncidents} type="button">Try again</button></div>}
          {loading ? <div className="list-state"><span className="spinner" />Loading incidents…</div> : filteredIncidents.length === 0 ? (
            <div className="empty-state"><span className="empty-icon"><Activity size={23} /></span><h3>{incidents.length ? 'No matching incidents' : 'Nothing on fire. Nice.'}</h3><p>{incidents.length ? 'Try adjusting your filters or search.' : 'When an incident comes up, your response starts here.'}</p>{!incidents.length && <button className="button button-secondary" onClick={() => setShowCreate(true)} type="button"><CirclePlus size={16} />Create your first incident</button>}</div>
          ) : (
            <div className="incident-list">
              {filteredIncidents.map((incident) => (
                <Link className="incident-row" key={incident._id} to={`/incidents/${incident._id}`}>
                  <span className={`severity-mark ${incident.severity?.toLowerCase()}`}><AlertTriangle size={17} /></span>
                  <span className="incident-info"><strong>{incident.title}</strong><span>{incident.service || 'Unassigned service'}<i />{incident.description}</span></span>
                  <span className={`severity-badge ${incident.severity?.toLowerCase()}`}>{incident.severity}</span>
                  <span className={`status-badge ${incident.status?.toLowerCase()}`}>{incident.status}</span>
                  <span className="incident-time"><Clock3 size={14} />{formatRelative(incident.updatedAt || incident.createdAt)}</span>
                  <ArrowUpRight className="row-arrow" size={16} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <footer className="dashboard-footer"><span>PulseOps <i /> Incident command center</span><span><ArrowUpRight size={13} /> Built for calm response</span></footer>
      </main>
      {showCreate && <CreateIncidentModal onClose={() => setShowCreate(false)} onCreated={(incident) => { setShowCreate(false); setIncidents((current) => [incident, ...current]) }} />}
    </div>
  )
}
