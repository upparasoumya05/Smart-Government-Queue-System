
import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Landmark,
  Loader2,
  Lock,
  LogIn,
  Mail,
  UserPlus
} from 'lucide-react'
import { useToast } from '../components/toastStore'
import { loginUser } from '../services/api'

function Login({ onBack, onRegister, onLogin }) {
  const { showToast } = useToast()

  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loginError, setLoginError] = useState('')

  const emailInputRef = useRef(null)
  const passwordInputRef = useRef(null)

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  useEffect(() => {
    const clearCredentials = () => {
      setFormData({ email: '', password: '' })
      setShowPassword(false)
      setLoginError('')
      if (emailInputRef.current) emailInputRef.current.value = ''
      if (passwordInputRef.current) passwordInputRef.current.value = ''
    }

    clearCredentials()
    window.addEventListener('pageshow', clearCredentials)
    return () => window.removeEventListener('pageshow', clearCredentials)
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    setIsSubmitting(true)
    setLoginError('')

    try {
      const response = await loginUser(
        formData.email.trim(),
        formData.password
      )

      setFormData({ email: '', password: '' })
      if (emailInputRef.current) emailInputRef.current.value = ''
      if (passwordInputRef.current) passwordInputRef.current.value = ''

      showToast({
        type: 'success',
        title: 'Login Successful',
        message: `Welcome back, ${response.fullName}!`
      })

      onLogin(response)
    } catch (error) {
      const msg = error.message || 'Invalid email or password.'
      setLoginError(msg)
      showToast({
        type: 'error',
        title: 'Login Failed',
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
            <Landmark size={24} />
          </div>
          <h1>SmartQueue Login</h1>
          <p>Login to access government services</p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} autoComplete="off">
          {loginError && (
            <div className="alert-banner alert-error" role="alert">
              <span className="alert-banner-content">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{loginError}</span>
              </span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Mail size={16} />
              </span>
              <input
                ref={emailInputRef}
                id="login-email"
                name="citizenEmail"
                className="form-control with-icon"
                type="email"
                autoComplete="off"
                placeholder="Enter your email"
                aria-invalid={Boolean(loginError)}
                value={formData.email}
                onChange={(e) => {
                  setLoginError('')
                  setFormData({
                    ...formData,
                    email: e.target.value
                  })
                }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Lock size={16} />
              </span>
              <input
                ref={passwordInputRef}
                id="login-password"
                name="citizenPassword"
                className="form-control with-icon with-action"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Enter your password"
                aria-invalid={Boolean(loginError)}
                value={formData.password}
                onChange={(e) => {
                  setLoginError('')
                  setFormData({
                    ...formData,
                    password: e.target.value
                  })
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
                Signing in...
              </>
            ) : (
              <>
                <LogIn size={17} />
                Login
              </>
            )}
          </button>

        </form>

        <div className="auth-divider">New citizen?</div>

        <div className="auth-footer-actions">
          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={onRegister}
          >
            <UserPlus size={16} />
            Create Account
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-full"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Back to Home
          </button>
        </div>

      </div>
    </div>
  )
}

export default Login
