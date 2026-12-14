import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  FileCheck2,
  Headset,
  LayoutDashboard,
  Loader2,
  Phone,
  Search,
  Square,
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

const DOCUMENTS_MAP = {
  'Income Certificate': [
    'Aadhaar Card',
    'Address Proof',
    'Income Proof'
  ],
  'Caste Certificate': [
    'Aadhaar Card',
    'Address Proof',
    'Family Caste Certificate'
  ],
  'Residence Certificate': [
    'Aadhaar Card',
    'Address Proof'
  ],
  'Aadhaar Update Assistance': [
    'Existing Aadhaar Card',
    'Valid Supporting Document'
  ],
  'Aadhaar Enrolment Assistance': [
    'Identity Proof',
    'Address Proof'
  ],
  'Ration Card Services': [
    'Existing Ration Card',
    'Aadhaar Card'
  ],
  'Ration Card Correction': [
    'Existing Ration Card',
    'Aadhaar Card',
    'Supporting Correction Document'
  ],
  'New Ration Card Assistance': [
    'Aadhaar Cards of Family Members',
    'Address Proof',
    'Family Details'
  ]
}

const DEFAULT_CHECKLIST = [
  'Valid Photo ID Proof',
  'Address Proof',
  'Supporting Service Document'
]

function CitizenAssistance({
  receptionist,
  departments = [],
  onBack,
  onTokenGenerated,
  onLogout,
  onGenerateWalkInToken,
  onViewQueue,
  onHome,
  queueCount = 0
}) {
  const { showToast } = useToast()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [selectedCitizen, setSelectedCitizen] = useState(null)

  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [department, setDepartment] = useState(receptionist?.departmentName || '')
  const [service, setService] = useState('')
  const [checkedDocs, setCheckedDocs] = useState({})
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedToken, setGeneratedToken] = useState(null)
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

  const checklistDocs = service ? (DOCUMENTS_MAP[service] || DEFAULT_CHECKLIST) : []

  function toggleDocCheck(docName) {
    setCheckedDocs((prev) => ({
      ...prev,
      [docName]: !prev[docName]
    }))
  }

  async function handleSearch(event) {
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
          message: 'No matching registered citizen found.'
        })
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Search Error',
        message: err.message || 'Unable to search citizens.'
      })
    } finally {
      setSearching(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isGenerating) return

    setError('')

    if (!name.trim() || !mobile.trim() || !department || !service || !selectedDeptObj) {
      const msg = 'Please complete all citizen and service fields.'
      setError(msg)
      showToast({ type: 'error', title: 'Missing Fields', message: msg })
      return
    }

    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      const msg = 'Please enter a valid 10-digit mobile number.'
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
      showToast({ type: 'error', title: 'Invalid Service', message: msg })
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
        tokenType: 'Assisted Walk-in'
      })

      const token = response.token
      setGeneratedToken(token)
      onTokenGenerated?.(token)

      showToast({
        type: 'success',
        title: 'Assisted Token Issued',
        message: `Token ${token.tokenNumber} issued for ${token.citizenName}.`
      })
    } catch (err) {
      const msg = err.message || 'Failed to issue assisted token.'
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
    { label: 'Walk-in Token', icon: UserPlus, active: false, onClick: onGenerateWalkInToken || onBack },
    {
      label: 'View Queue',
      icon: ClipboardList,
      active: false,
      badge: queueCount > 0 ? queueCount : null,
      onClick: onViewQueue || onBack
    },
    { label: 'Citizen Assistance', icon: Headset, active: true, onClick: () => {} }
  ]

  return (
    <PortalLayout
      roleLabel="Receptionist Desk"
      roleIcon={Headset}
      breadcrumb="Front Desk / Citizen Assistance"
      pageTitle="Citizen Assistance"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="form-panel-centered">
        <div className="page-hero-header">
          <div>
            <h1>Citizen Assistance</h1>
            <p>Look up registered citizens, verify required documents, and issue queue tokens.</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        </div>

        {/* Search Registered Citizens */}
        <div className="surface-panel" style={{ marginBottom: 20 }}>
          <div className="panel-header" style={{ marginBottom: 12 }}>
            <h3>
              <Search size={17} style={{ color: 'var(--teal-400)' }} />
              Search Citizen Profile
            </h3>
          </div>

          <form
            className="search-bar-row"
            onSubmit={handleSearch}
          >
            <div className="input-wrapper search-input-flex">
              <span className="input-icon">
                <Search size={15} />
              </span>
              <input
                aria-label="Search citizen profile"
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
                <div key={citizen.id} className="service-row" style={{ padding: '10px 12px' }}>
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
                    onClick={() => {
                      setSelectedCitizen(citizen)
                      setName(citizen.fullName || '')
                      setMobile(citizen.mobile || '')
                      setSearchResults([])
                      setError('')
                    }}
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
                Assisting Registered Citizen: {selectedCitizen.fullName} ({selectedCitizen.mobile})
              </span>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Clear selected citizen"
                onClick={() => {
                  setSelectedCitizen(null)
                  setName('')
                  setMobile('')
                }}
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>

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
              <label htmlFor="assist-name">Citizen Name</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <User size={16} />
                </span>
                <input
                  id="assist-name"
                  className="form-control with-icon"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter citizen name"
                  disabled={Boolean(selectedCitizen)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="assist-mobile">Mobile Number</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <Phone size={16} />
                </span>
                <input
                  id="assist-mobile"
                  className="form-control with-icon"
                  type="tel"
                  value={mobile}
                  onChange={(event) => setMobile(event.target.value)}
                  placeholder="Enter 10-digit mobile number"
                  maxLength="10"
                  disabled={Boolean(selectedCitizen)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="assist-dept">Department</label>
              <select
                id="assist-dept"
                className="form-control"
                value={department}
                onChange={(event) => {
                  setDepartment(event.target.value)
                  setService('')
                  setCheckedDocs({})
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
              <label htmlFor="assist-service">Service</label>
              <select
                id="assist-service"
                className="form-control"
                value={service}
                onChange={(event) => {
                  setService(event.target.value)
                  setCheckedDocs({})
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

            {service && (
              <div className="checklist-card">
                <h3>
                  <FileCheck2 size={17} />
                  Document Checklist
                </h3>
                <p className="checklist-subtitle">Documents to prepare:</p>

                <div className="checklist-items">
                  {checklistDocs.map((document, index) => {
                    const isChecked = !!checkedDocs[document]
                    return (
                      <div
                        key={index}
                        className={`checklist-item ${isChecked ? 'checked' : ''}`}
                        onClick={() => toggleDocCheck(document)}
                        role="checkbox"
                        aria-checked={isChecked}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            toggleDocCheck(document)
                          }
                        }}
                      >
                        {isChecked ? (
                          <CheckSquare size={17} style={{ color: 'var(--teal-400)', flexShrink: 0 }} />
                        ) : (
                          <Square size={17} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
                        )}
                        <span>✓ {document}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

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
                  Generate Citizen Token
                </>
              )}
            </button>
          </form>

          {generatedToken && (
            <div className="token-result token-result-banner">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#86efac', fontWeight: 700, fontSize: 14 }}>
                <CheckCircle2 size={18} />
                Assisted Token Generated!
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

export default CitizenAssistance
