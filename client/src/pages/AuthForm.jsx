import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/format'

// Login and sign up share one form
export default function AuthForm({ mode }) {
  const signup = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      if (signup) await register(form.username, form.email, form.password)
      else await login(form.email, form.password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err, signup ? 'Sign up failed' : 'Login failed'))
      setLoading(false)
    }
  }

  return (
    <div className="page auth-page">
      <p className="logo">SnackTracker</p>
      <h1 className="title">{signup ? 'Make an account' : 'Welcome back'}</h1>
      <form className="card stack-sm" onSubmit={submit}>
        {signup && (
          <label className="field">Username
            <input value={form.username} onChange={set('username')} autoComplete="username" autoCapitalize="none" required />
          </label>
        )}
        <label className="field">Email
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required autoFocus={!signup} />
        </label>
        <label className="field">Password
          <input type="password" value={form.password} onChange={set('password')} required
            minLength={signup ? 8 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={loading}>
          {loading ? 'One sec…' : signup ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <p className="center small">
        {signup ? <>Have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Make an account</Link></>}
      </p>
    </div>
  )
}
