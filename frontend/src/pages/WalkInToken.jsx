import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Headset,
  LayoutDashboard,
  Loader2,
  Phone,
  Search,
  Ticket,
  User,
  UserCheck,
  UserPlus,
  X
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import { useToast } from '../components/toastStore'
import { createWalkInToken, searchRegisteredCitizens } from '../services/api'

function WalkInToken({
  receptionist,
  departments = [],
  onBack,
  onTokenGenerated,
  onLogout,
  onViewQueue,
  onCitizenAssistance,
  onHome,
  queueCount = 0
}) {
  const { showToast } = useToast()

  // Citizen search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [selectedCitizen, setSelectedCitizen] = useState(null)

  // Walk-in form state
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [department, setDepartment] = useState(receptionist?.departmentName || '')
  const [service, setService] = useState('')
  const [generatedToken, setGeneratedToken] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')

  const activeDepartments = departments.filter(
    (dept) => !dept.status || dept.status === 'Active'
  )
  const selectedDeptObj = activeDepartments.find((dept) => dept.name === department)
  const availableServices = selectedDeptObj
    ? (selectedDeptObj.services || []).filter(
        (svc) => !svc.status || svc.status === 'Active'
      )
    : []

  async function handleCitizenSearch(event) {
    event.preventDefault()
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    try {
      setSearching(true)
      const results = await searchRegisteredCitizens(searchQuery.trim())
      setSearchResults(results)
      if (results.length === 0) {
        showToast({
          type: 'info',
          title: 'No Citizens Found',
          message: 'No registered citizens matched your query. You can enter walk-in details below.'
        })
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Search Failed',
        message: err.message || 'Unable to search registered citizens.'
      })
    } finally {
      setSearching(false)
    }
  }

  function handleSelectCitizen(citizen) {
    setSelectedCitizen(citizen)
    setName(citizen.fullName || '')
    setMobile(citizen.mobile || '')
    setSearchResults([])
    setError('')
  }

  function clearSelectedCitizen() {
    setSelectedCitizen(null)
    setName('')
    setMobile('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isGenerating) return

    setError('')

    if (!name.trim() || !mobile.trim() || !department || !service || !selectedDeptObj) {
      const msg = 'Please fill in all fields.'
      setError(msg)
      showToast({
        type: 'error',
        title: 'Missing Fields',
        message: msg
      })
      return
    }

    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      const msg = 'Please enter a valid 10-digit Indian mobile number.'
      setError(msg)
      showToast({
        type: 'error',
        title: 'Invalid Mobile Number',
        message: msg
      })
      return
    }

    const selectedServiceObj = availableServices.find((item) => item.name === service)
    if (!selectedServiceObj) {
      const msg = 'Please select a valid active service.'
      setError(msg)
      showToast({
        type: 'error',
        title: 'Invalid Service',
        message: msg
      })
      return
    }

    try {
      setIsGenerating(true)

      const response = await createWalkInToken({
        citizenId: selectedCitizen?.id || null,
        fullName: name.trim(),
        mobile: mobile.trim(),
        email: selectedCitizen?.email || null,
        departmentId: selectedDeptObj.id,
        serviceId: selectedServiceObj.id,
        tokenType: 'Walk-in'
      })

      const token = response.token
      setGeneratedToken(token)
      onTokenGenerated?.(token)

      showToast({
        type: 'success',
        title: 'Walk-in Token Generated!',
        message: `Token ${token.tokenNumber} issued for ${token.citizenName}.`
      })
    } catch (err) {
      const msg = err.message || 'Failed to generate walk-in token.'
      setError(msg)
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
    { label: 'Dashboard', icon: LayoutDashboard, active: false, onClick: onBack },
    { label: 'Walk-in Token', icon: UserPlus, active: true, onClick: () => {} },
    {
      label: 'View Queue',
      icon: ClipboardList,
      active: false,
      badge: queueCount > 0 ? queueCount : null,
      onClick: onViewQueue || onBack
    },
    { label: 'Citizen Assistance', icon: Headset, active: false, onClick: onCitizenAssistance || onBack }
  ]

  return (
    <PortalLayout
      roleLabel="Receptionist Desk"
      roleIcon={Headset}
      breadcrumb="Front Desk / Walk-in Token"
      pageTitle="Walk-in Token Generation"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="form-panel-centered">
        <div className="page-hero-header">
          <div>
            <h1>Walk-in Token Generation</h1>
            <p>Search registered citizens or enter walk-in details to issue a queue token.</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        </div>

        {/* Receptionist Context Strip */}
        {receptionist && (
          <div className="detail-grid" style={{ marginBottom: 18 }}>
            <div className="detail-box">
              <span>Receptionist</span>
              <strong>{receptionist.fullName}</strong>
            </div>
            <div className="detail-box">
              <span>Assigned Department</span>
              <strong>{receptionist.departmentName || '—'}</strong>
            </div>
            <div className="detail-box">
              <span>Assigned Counter</span>
              <strong style={{ color: 'var(--teal-300)' }}>
                {receptionist.counterName || 'Not Assigned'}
              </strong>
            </div>
          </div>
        )}

        {/* Registered Citizen Search Card */}
        <div className="surface-panel" style={{ marginBottom: 20 }}>
          <div className="panel-header" style={{ marginBottom: 12 }}>
            <h3>
              <Search size={17} style={{ color: 'var(--teal-400)' }} />
              Search Registered Citizen (Optional)
            </h3>
          </div>

          <form
            className="search-bar-row"
            onSubmit={handleCitizenSearch}
          >
            <div className="input-wrapper search-input-flex">
              <span className="input-icon">
                <Search size={15} />
              </span>
              <input
                aria-label="Search registered citizen"
                className="form-control with-icon"
                type="text"
                placeholder="Search by name, email, or mobile..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary" disabled={searching}>
              {searching ? <Loader2 size={15} className="spin-icon" /> : <Search size={15} />}
              Search
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="form-stack" style={{ marginTop: 14 }}>
              {searchResults.map((citizen) => (
                <div
                  key={citizen.id}
                  className="service-row"
                  style={{ padding: '10px 12px' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>
                      {citizen.fullName}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {citizen.mobile} • {citizen.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSelectCitizen(citizen)}
                  >
                    <UserCheck size={14} />
                    Select
                  </button>
                </div>
              ))}
            </div>
          )}

          {selectedCitizen && (
            <div
              style={{
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(20, 184, 166, 0.14)',
                border: '1px solid rgba(45, 212, 191, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10
              }}
            >
              <span style={{ fontSize: 13.5, color: 'var(--teal-300)', fontWeight: 600 }}>
                Linked Registered Citizen: {selectedCitizen.fullName} ({selectedCitizen.mobile})
              </span>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Clear selected citizen"
                onClick={clearSelectedCitizen}
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Walk-in Token Form */}
        <div className="surface-panel highlight-border">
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
              <label htmlFor="walkin-name">Citizen Name</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <User size={16} />
                </span>
                <input
                  id="walkin-name"
                  className="form-control with-icon"
                  type="text"
                  placeholder="Enter citizen name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={Boolean(selectedCitizen)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="walkin-mobile">Mobile Number</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <Phone size={16} />
                </span>
                <input
                  id="walkin-mobile"
                  className="form-control with-icon"
                  type="tel"
                  placeholder="Enter 10-digit mobile number"
                  value={mobile}
                  onChange={(event) => setMobile(event.target.value)}
                  maxLength="10"
                  disabled={Boolean(selectedCitizen)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="walkin-dept">Select Department</label>
              <select
                id="walkin-dept"
                className="form-control"
                value={department}
                onChange={(event) => {
                  setDepartment(event.target.value)
                  setService('')
                  setGeneratedToken(null)
                }}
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
              <label htmlFor="walkin-service">Select Service</label>
              <select
                id="walkin-service"
                className="form-control"
                value={service}
                onChange={(event) => {
                  setService(event.target.value)
                  setGeneratedToken(null)
                }}
                disabled={!department || availableServices.length === 0}
                required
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
                  Issuing Token...
                </>
              ) : (
                <>
                  <Ticket size={17} />
                  Generate Walk-in Token
                </>
              )}
            </button>
          </form>

          {generatedToken && (
            <div className="token-result token-result-banner">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#86efac', fontWeight: 700, fontSize: 14 }}>
                <CheckCircle2 size={18} />
                Walk-in Token Generated!
              </div>

              <div className="token-number-display">{generatedToken.tokenNumber}</div>

              <div style={{ marginBottom: 14 }}>
                <StatusBadge status={generatedToken.status || 'Waiting'} />
              </div>

              <div className="token-details-grid">
                <div className="token-detail-cell">
                  <span>Citizen</span>
                  <strong>{generatedToken.citizenName}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Mobile</span>
                  <strong>{generatedToken.citizenMobile}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Department</span>
                  <strong>{generatedToken.departmentName}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Service</span>
                  <strong>{generatedToken.serviceName}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Type</span>
                  <strong>{generatedToken.tokenType}</strong>
                </div>
              </div>

              <QueueProgress status={generatedToken.status || 'Waiting'} />
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  )
}

export default WalkInToken
