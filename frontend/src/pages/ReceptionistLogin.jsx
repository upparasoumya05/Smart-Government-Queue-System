import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Eye,
  EyeOff,
  Headset,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail
} from 'lucide-react'
import { useToast } from '../components/toastStore'
import {
  activateStaffAccount,
  loginReceptionist,
  setPortalSession
} from '../services/api'

function ReceptionistLogin({ onBack, onLogin }) {
  const { showToast } = useToast()

  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    try {
      setIsSubmitting(true)
      setError('')

      if (mode === 'activate') {
        const activated = await activateStaffAccount({
          email: email.trim(),
          employeeId: employeeId.trim(),
          password
        })

        if (activated.normalizedRole !== 'RECEPTIONIST') {
          throw new Error('This Employee ID belongs to a Counter Staff role, not Receptionist.')
        }

        const profile = { ...activated, userId: activated.id }
        setPortalSession('RECEPTIONIST', { token: activated.token, user: profile })

        showToast({
          type: 'success',
          title: 'Account Activated',
          message: `Welcome, ${profile.fullName}! Your password has been set.`
        })

        onLogin(profile)
        return
      }

      const response = await loginReceptionist(email.trim(), password)
      const receptionist = response.receptionist

      showToast({
        type: 'success',
        title: 'Receptionist Login Successful',
        message: `Welcome, ${receptionist.fullName}!`
      })

      onLogin(receptionist)
    } catch (err) {
      const msg = err.message || 'Authorized receptionist account required.'
      setError(msg)
      showToast({
        type: 'error',
        title: mode === 'activate' ? 'Activation Failed' : 'Login Failed',
        message: msg
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-page page-transition">
      <div className="auth-shell">
        <div className="auth-header">
          <div className="auth-icon-badge">
            <Headset size={24} />
          </div>
          <h1>{mode === 'activate' ? 'Activate Receptionist Account' : 'Receptionist Login'}</h1>
          <p>
            {mode === 'activate'
              ? 'First-time sign in: verify your Employee ID and set a password'
              : 'Sign in with your authorized Receptionist credentials'}
          </p>
        </div>

        <div className="filter-pills" style={{ justifyContent: 'center', marginBottom: 18 }}>
          <button
            type="button"
            aria-pressed={mode === 'login'}
            className={`filter-pill ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login')
              setError('')
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            aria-pressed={mode === 'activate'}
            className={`filter-pill ${mode === 'activate' ? 'active' : ''}`}
            onClick={() => {
              setMode('activate')
              setError('')
            }}
          >
            Activate Account
          </button>
        </div>

        {error && (
          <div className="alert-banner alert-error" role="alert">
            <span className="alert-banner-content">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="receptionist-email">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Mail size={16} />
              </span>
              <input
                id="receptionist-email"
                className="form-control with-icon"
                type="email"
                placeholder="Enter receptionist email"
                aria-invalid={Boolean(error)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                required
              />
            </div>
          </div>

          {mode === 'activate' && (
            <div className="form-group">
              <label htmlFor="receptionist-empid">Employee ID</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <BadgeCheck size={16} />
                </span>
                <input
                  id="receptionist-empid"
                  className="form-control with-icon"
                  type="text"
                  placeholder="e.g. EMP-1003"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="receptionist-password">
              {mode === 'activate' ? 'Create Password (min 6 chars)' : 'Password'}
            </label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Lock size={16} />
              </span>
              <input
                id="receptionist-password"
                className="form-control with-icon with-action"
                type={showPassword ? 'text' : 'password'}
                placeholder={mode === 'activate' ? 'Set your login password' : 'Enter your password'}
                minLength={mode === 'activate' ? 6 : undefined}
                aria-invalid={Boolean(error)}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                required
              />
              <button
                type="button"
                className="input-action-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={17} className="spin-icon" />
                {mode === 'activate' ? 'Activating Account...' : 'Signing In...'}
              </>
            ) : mode === 'activate' ? (
              <>
                <KeyRound size={17} />
                Activate &amp; Sign In
              </>
            ) : (
              <>
                <LogIn size={17} />
                Login as Receptionist
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          className="btn btn-ghost btn-full"
          style={{ marginTop: 14 }}
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          Back to Home
        </button>
      </div>
    </div>
  )
}

export default ReceptionistLogin
