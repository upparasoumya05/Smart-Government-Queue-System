import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Shield
} from 'lucide-react'
import { useToast } from '../components/toastStore'
import { loginAdmin } from '../services/api'

function AdminLogin({ onBack, onLogin }) {
  const { showToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    try {
      setIsSubmitting(true)
      setError('')

      const response = await loginAdmin(email.trim(), password)

      setEmail('')
      setPassword('')

      showToast({
        type: 'success',
        title: 'Admin Login Successful',
        message: `Welcome, ${response.fullName}!`
      })

      onLogin(response)
    } catch (err) {
      const msg = err.message || 'Authorized administrator credentials required.'
      setError(msg)
      showToast({
        type: 'error',
        title: 'Admin Login Failed',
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
            <Shield size={24} />
          </div>
          <h1>Admin Portal Login</h1>
          <p>Sign in with an authorized Administrator account</p>
        </div>

        {error && (
          <div className="alert-banner alert-error" role="alert">
            <span className="alert-banner-content">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} autoComplete="off">
          <div className="form-group">
            <label htmlFor="admin-email">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Mail size={16} />
              </span>
              <input
                id="admin-email"
                name="adminEmail"
                className="form-control with-icon"
                type="email"
                autoComplete="off"
                placeholder="Enter administrator email"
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

          <div className="form-group">
            <label htmlFor="admin-password">Password</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Lock size={16} />
              </span>
              <input
                id="admin-password"
                name="adminPassword"
                className="form-control with-icon with-action"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Enter your password"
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
                Verifying...
              </>
            ) : (
              <>
                <LogIn size={17} />
                Login as Admin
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

export default AdminLogin
