import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  UserCog
} from 'lucide-react'
import { useToast } from '../components/toastStore'
import {
  activateStaffAccount,
  loginStaff,
  setPortalSession
} from '../services/api'

function StaffLogin({ onBack, onLogin }) {
  const { showToast } = useToast()

  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  function formatStaffSession(authData) {
    return {
      ...authData,
      department: authData.departmentName || '',
      assignedCounter: authData.counterName || '',
      assignedCounterId: authData.counterId || null
    }
  }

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

        if (activated.normalizedRole !== 'STAFF') {
          throw new Error('This Employee ID belongs to a Receptionist account, not Counter Staff.')
        }

        const formatted = formatStaffSession(activated)
        setPortalSession('STAFF', { token: activated.token, user: formatted })

        showToast({
          type: 'success',
          title: 'Staff Account Activated',
          message: `Welcome, ${formatted.fullName}!`
        })

        onLogin(formatted)
        return
      }

      const response = await loginStaff(email.trim(), password)
      const formatted = formatStaffSession(response)
      setPortalSession('STAFF', { token: response.token, user: formatted })

      showToast({
        type: 'success',
        title: 'Staff Login Successful',
        message: `Welcome, ${formatted.fullName}!`
      })

      onLogin(formatted)
    } catch (err) {
      const msg = err.message || 'Authorized Counter Staff account required.'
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
            <UserCog size={24} />
          </div>
          <h1>{mode === 'activate' ? 'Activate Staff Account' : 'Counter Staff Login'}</h1>
          <p>
            {mode === 'activate'
              ? 'Verify your Employee ID and set a secure password to sign in'
              : 'Sign in with your authorized Counter Staff credentials'}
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
            <label htmlFor="staff-login-email">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Mail size={16} />
              </span>
              <input
                id="staff-login-email"
                className="form-control with-icon"
                type="email"
                placeholder="Enter staff email"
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
              <label htmlFor="staff-login-empid">Employee ID</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <BadgeCheck size={16} />
                </span>
                <input
                  id="staff-login-empid"
                  className="form-control with-icon"
                  type="text"
                  placeholder="e.g. EMP-1002"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="staff-login-password">
              {mode === 'activate' ? 'Create Password (min 6 chars)' : 'Password'}
            </label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Lock size={16} />
              </span>
              <input
                id="staff-login-password"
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
                {mode === 'activate' ? 'Activating...' : 'Signing In...'}
              </>
            ) : mode === 'activate' ? (
              <>
                <KeyRound size={17} />
                Activate &amp; Sign In
              </>
            ) : (
              <>
                <LogIn size={17} />
                Login as Staff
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

export default StaffLogin
