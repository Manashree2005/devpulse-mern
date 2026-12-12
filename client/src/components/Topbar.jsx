import { Activity, LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Topbar({ backLink = false }) {
  const { user, logout } = useAuth()
  const initials = (user?.name || 'PulseOps')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="topbar">
      <Link className="brand" to="/dashboard">
        <span className="brand-mark"><Activity size={20} strokeWidth={2.5} /></span>
        Pulse<span>Ops</span>
      </Link>
      {backLink ? (
        <Link className="back-link" to="/dashboard"><span aria-hidden="true">←</span>All incidents</Link>
      ) : (
        <div className="topbar-meta">
          <span className="system-status"><span className="live-dot" /> All systems operational</span>
          <span className="avatar" title={user?.name || 'Account'}>{initials}</span>
          <button className="sign-out-button" onClick={logout} type="button"><LogOut size={15} />Sign out</button>
        </div>
      )}
    </header>
  )
}
