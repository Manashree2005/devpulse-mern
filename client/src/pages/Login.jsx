import { useState } from 'react'
import { Activity, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function getErrorMessage(error) {
  return error.response?.data?.message || 'Something went wrong. Please try again.'
}

export default function Login() {
  const [registerMode, setRegisterMode] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { user, loading, login, register } = useAuth()
  const navigate = useNavigate()

  if (loading) return <div className="screen-loader">Loading PulseOps…</div>
  if (user) return <Navigate to="/dashboard" replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (registerMode) await register(form)
      else await login({ email: form.email, password: form.password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="brand brand-light" to="/">
          <span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span>
          Pulse<span>Ops</span>
        </Link>
        <div className="story-copy">
          <div className="eyebrow"><span className="live-dot" /> INCIDENT RESPONSE, IN SYNC</div>
          <h1>Clarity when<br />every second counts.</h1>
          <p>One calm place to coordinate incidents, keep your team informed, and learn from every outage.</p>
          <div className="story-note">
            <ShieldCheck size={19} />
            <span>Built for resilient teams<br /><strong>Stay focused. Stay in control.</strong></span>
          </div>
        </div>
        <div className="story-footer">PULSEOPS INCIDENT MANAGEMENT</div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-brand"><span className="brand-mark"><Activity size={19} /></span> PulseOps</div>
          <div className="auth-heading">
            <span className="section-kicker">{registerMode ? 'GET STARTED' : 'WELCOME BACK'}</span>
            <h2>{registerMode ? 'Create your account' : 'Sign in to PulseOps'}</h2>
            <p>{registerMode ? 'Start bringing your incident response together.' : 'Your team’s operational picture, all in one place.'}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {registerMode && (
              <label className="field">
                <span>Full name</span>
                <input autoComplete="name" name="name" onChange={updateField} placeholder="Alex Morgan" required value={form.name} />
              </label>
            )}
            <label className="field">
              <span>Work email</span>
              <input autoComplete="email" name="email" onChange={updateField} placeholder="you@company.com" required type="email" value={form.email} />
            </label>
            <label className="field">
              <span>Password</span>
              <span className="password-wrap">
                <input autoComplete={registerMode ? 'new-password' : 'current-password'} minLength={registerMode ? 8 : undefined} name="password" onChange={updateField} placeholder="Enter your password" required type={showPassword ? 'text' : 'password'} value={form.password} />
                <button aria-label={showPassword ? 'Hide password' : 'Show password'} className="icon-button password-toggle" onClick={() => setShowPassword((shown) => !shown)} type="button">
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
              {registerMode && <small className="field-hint">Use at least 8 characters.</small>}
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" disabled={submitting} type="submit">
              {submitting ? 'Please wait…' : registerMode ? 'Create account' : 'Sign in'}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {registerMode ? 'Already have an account?' : 'New to PulseOps?'}
            <button onClick={() => { setRegisterMode((mode) => !mode); setError('') }} type="button">
              {registerMode ? 'Sign in' : 'Create an account'}
            </button>
          </p>
          <p className="auth-legal">By continuing, you agree to use PulseOps responsibly and keep your team’s incident data secure.</p>
        </div>
      </section>
    </main>
  )
}
