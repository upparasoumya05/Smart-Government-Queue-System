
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
  Phone,
  User,
  UserPlus
} from 'lucide-react'
import { useToast } from '../components/toastStore'
import { registerUser } from '../services/api'

function Register({ onBack, onLogin }) {
  const { showToast } = useToast()

  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [mobileError, setMobileError] = useState('')

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: ''
  })

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    const trimmedMobile = formData.mobile.trim()
    if (!/^[6-9]\d{9}$/.test(trimmedMobile)) {
      const msg = 'Enter a valid 10-digit Indian mobile number starting with 6-9.'
      setMobileError(msg)
      setFormError(msg)
      return
    }

    setIsSubmitting(true)
    setFormError('')
    setMobileError('')

    try {
      await registerUser({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        mobile: trimmedMobile,
        password: formData.password
      })

      showToast({
        type: 'success',
        title: 'Account Created',
        message: 'Your account has been created successfully. Please login.'
      })

      setFormData({
        fullName: '',
        email: '',
        mobile: '',
        password: ''
      })

      onLogin()
    } catch (error) {
      const msg = error.message || 'Unable to create your account.'
      setFormError(msg)
      showToast({
        type: 'error',
        title: 'Registration Failed',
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
            <UserPlus size={24} />
          </div>
          <h1>Citizen Registration</h1>
          <p>Create your SmartQueue account</p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          {formError && (
            <div className="alert-banner alert-error" role="alert">
              <span className="alert-banner-content">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{formError}</span>
              </span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="register-name">Full Name</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <User size={16} />
              </span>
              <input
                id="register-name"
                className="form-control with-icon"
                type="text"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    fullName: e.target.value
                  })
                }
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Mail size={16} />
              </span>
              <input
                id="register-email"
                className="form-control with-icon"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    email: e.target.value
                  })
                }
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-mobile">Mobile Number</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Phone size={16} />
              </span>
              <input
                id="register-mobile"
                className="form-control with-icon"
                type="tel"
                maxLength={10}
                placeholder="10-digit mobile number"
                aria-invalid={Boolean(mobileError)}
                aria-describedby={mobileError ? 'register-mobile-error' : undefined}
                value={formData.mobile}
                onChange={(e) => {
                  setMobileError('')
                  setFormError('')
                  setFormData({
                    ...formData,
                    mobile: e.target.value.replace(/\D/g, '').slice(0, 10)
                  })
                }}
                required
              />
            </div>
            {mobileError && (
              <span id="register-mobile-error" className="field-error">
                {mobileError}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <Lock size={16} />
              </span>
              <input
                id="register-password"
                className="form-control with-icon with-action"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    password: e.target.value
                  })
                }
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
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus size={17} />
                Create Account
              </>
            )}
          </button>

        </form>

        <div className="auth-inline-row">
          <span>Already registered?</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onLogin}
          >
            <LogIn size={14} />
            Login
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-full"
          style={{ marginTop: 10 }}
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          Back to Home
        </button>

      </div>
    </div>
  )
}

export default Register
