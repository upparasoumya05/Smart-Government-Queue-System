
import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Building2,
  CheckCircle2,
  Fingerprint,
  History,
  LayoutDashboard,
  Loader2,
  PlusCircle,
  SearchCheck,
  Ticket,
  UserCheck,
  Wheat
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import { useToast } from '../components/toastStore'
import { createToken } from '../services/api'

const FALLBACK_DEPARTMENTS = [
  {
    id: 1,
    name: 'MeeSeva',
    code: 'MS',
    status: 'Active',
    services: [
      { id: 101, name: 'Income Certificate', status: 'Active' },
      { id: 102, name: 'Caste Certificate', status: 'Active' },
      { id: 103, name: 'Residence Certificate', status: 'Active' }
    ]
  },
  {
    id: 2,
    name: 'Aadhaar Services',
    code: 'AD',
    status: 'Active',
    services: [
      { id: 201, name: 'Aadhaar Update Assistance', status: 'Active' },
      { id: 202, name: 'Aadhaar Enrolment Assistance', status: 'Active' }
    ]
  },
  {
    id: 3,
    name: 'Civil Supplies',
    code: 'CS',
    status: 'Active',
    services: [
      { id: 301, name: 'Ration Card Services', status: 'Active' },
      { id: 302, name: 'Ration Card Correction', status: 'Active' },
      { id: 303, name: 'New Ration Card Assistance', status: 'Active' }
    ]
  }
]

function getDeptIcon(name) {
  if (name === 'Aadhaar Services') return Fingerprint
  if (name === 'Civil Supplies') return Wheat
  return Building2
}

function GenerateToken({
  departments = FALLBACK_DEPARTMENTS,
  currentUser,
  onBack,
  onTokenGenerated,
  onLogout,
  onTrackToken,
  onHistory,
  onNotifications,
  onHome,
  tokenCount = 0,
  notificationCount = 0
}) {
  const { showToast } = useToast()

  const [department, setDepartment] = useState('')
  const [service, setService] = useState('')
  const [generatedToken, setGeneratedToken] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [formError, setFormError] = useState('')

  const activeDepartments = departments.filter(
    (dept) => dept.status === 'Active'
  )

  const selectedDeptObj = activeDepartments.find(
    (dept) => dept.name === department
  )

  const availableServices = selectedDeptObj
    ? selectedDeptObj.services.filter(
        (svc) => svc.status === 'Active'
      )
    : []

  function handleDepartmentChange(event) {
    setDepartment(event.target.value)
    setService('')
    setGeneratedToken('')
    if (formError) setFormError('')
  }

  // Generate and save token in MySQL
  async function handleSubmit(event) {
    event.preventDefault()

    if (!department || !service || !selectedDeptObj) {
      const msg = 'Please select department and service.'
      setFormError(msg)
      showToast({
        type: 'error',
        title: 'Selection Required',
        message: msg
      })
      return
    }

    if (!currentUser || !currentUser.id) {
      const msg = 'Please login again before generating a token.'
      setFormError(msg)
      showToast({
        type: 'error',
        title: 'Login Required',
        message: msg
      })
      return
    }

    const selectedService = availableServices.find(
      (item) => item.name === service
    )

    if (!selectedService) {
      const msg = 'Please select a valid service.'
      setFormError(msg)
      showToast({
        type: 'error',
        title: 'Invalid Service',
        message: msg
      })
      return
    }

    try {
      setIsGenerating(true)
      setFormError('')

      const response = await createToken(
        currentUser.id,
        selectedDeptObj.id,
        selectedService.id
      )

      const newToken = {
        id: response.id,
        number: response.tokenNumber,
        department: response.departmentName,
        service: response.serviceName,
        type: response.tokenType,
        status: response.status,
        createdAt: response.createdAt
      }

      setGeneratedToken(newToken.number)

      if (onTokenGenerated) {
        onTokenGenerated(newToken)
      }

      showToast({
        type: 'success',
        title: 'Token Generated Successfully!',
        message: `Token ${newToken.number} issued for ${newToken.department}.`
      })
    } catch (error) {
      console.error('Token Generation Error:', error)
      const msg = error.message || 'Unable to generate token. Please try again.'
      setFormError(msg)

      showToast({
        type: 'error',
        title: 'Token Generation Failed',
        message: msg
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const navItems = [
    {
      label: 'Dashboard',
      icon: LayoutDashboard,
      active: false,
      onClick: onBack
    },
    {
      label: 'Generate Token',
      icon: PlusCircle,
      active: true,
      onClick: () => {}
    },
    {
      label: 'Track Token',
      icon: SearchCheck,
      active: false,
      onClick: onTrackToken || onBack
    },
    {
      label: 'Token History',
      icon: History,
      active: false,
      badge: tokenCount > 0 ? tokenCount : null,
      onClick: onHistory || onBack
    },
    {
      label: 'Notifications',
      icon: Bell,
      active: false,
      badge: notificationCount > 0 ? notificationCount : null,
      onClick: onNotifications || onBack
    }
  ]

  return (
    <PortalLayout
      roleLabel="Citizen Portal"
      roleIcon={UserCheck}
      breadcrumb="Citizen Services / Generate Token"
      pageTitle="Generate Queue Token"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
      unreadNotificationCount={notificationCount}
      onNotificationsClick={onNotifications}
    >
      <div className="form-panel-centered">
        <div className="page-hero-header">
          <div>
            <h1>Generate Queue Token</h1>
            <p>Select your government department and service.</p>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        </div>

        <div className="surface-panel highlight-border">
          <div className="filter-pills" style={{ marginBottom: 20 }}>
            {activeDepartments.map((dept) => {
              const Icon = getDeptIcon(dept.name)

              return (
                <button
                  key={dept.id}
                  type="button"
                  aria-pressed={department === dept.name}
                  className={`filter-pill ${
                    department === dept.name ? 'active' : ''
                  }`}
                  onClick={() => {
                    setDepartment(dept.name)
                    setService('')
                    setGeneratedToken('')
                    if (formError) setFormError('')
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7
                  }}
                >
                  <Icon size={14} />
                  {dept.name}
                </button>
              )
            })}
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
              <label htmlFor="citizen-dept">Select Department</label>

              <select
                id="citizen-dept"
                className="form-control"
                value={department}
                aria-invalid={Boolean(formError && !department)}
                onChange={handleDepartmentChange}
                required
              >
                <option value="">Choose Department</option>

                {activeDepartments.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="citizen-service">Select Service</label>

              <select
                id="citizen-service"
                className="form-control"
                value={service}
                onChange={(event) => {
                  setService(event.target.value)
                  setGeneratedToken('')
                }}
                required
                disabled={!department || availableServices.length === 0}
              >
                <option value="">
                  {department && availableServices.length === 0
                    ? 'No active services in this department'
                    : 'Choose Service'}
                </option>

                {availableServices.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={17} className="spin-icon" />
                  Generating Token...
                </>
              ) : (
                <>
                  <Ticket size={17} />
                  Generate Token
                </>
              )}
            </button>
          </form>

          {generatedToken && (
            <div className="token-result token-result-banner">
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#86efac',
                  fontWeight: 700,
                  fontSize: 14
                }}
              >
                <CheckCircle2 size={18} />
                Token Generated Successfully!
              </div>

              <div className="token-number-display">
                {generatedToken}
              </div>

              <div style={{ marginBottom: 14 }}>
                <StatusBadge status="Waiting" />
              </div>

              <div className="token-details-grid">
                <div className="token-detail-cell">
                  <span>Department</span>
                  <strong>{department}</strong>
                </div>

                <div className="token-detail-cell">
                  <span>Service</span>
                  <strong>{service}</strong>
                </div>
              </div>

              <QueueProgress status="Waiting" />

              <p
                style={{
                  marginTop: 14,
                  fontSize: 13.5,
                  color: 'var(--text-muted)'
                }}
              >
                Please wait for your turn.
              </p>
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  )
}

export default GenerateToken
