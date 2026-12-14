
import { useState } from 'react'

import {
  AlertCircle,
  ArrowLeft,
  Bell,
  History,
  LayoutDashboard,
  Loader2,
  PlusCircle,
  SearchCheck,
  Ticket,
  UserCheck
} from 'lucide-react'

import PortalLayout from '../components/PortalLayout'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import EmptyState from '../components/EmptyState'
import { trackToken } from '../services/api'

function TrackToken({
  onBack,
  onLogout,
  onGenerateToken,
  onHistory,
  onNotifications,
  onHome,
  tokenCount = 0,
  notificationCount = 0
}) {

  const [tokenNumber, setTokenNumber] = useState('')
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Search token
  const handleSearch = async (e) => {
    e.preventDefault()

    if (!tokenNumber.trim()) {
      setError('Please enter your token number.')
      setToken(null)
      return
    }

    try {
      setLoading(true)
      setError('')
      setToken(null)

      const result = await trackToken(tokenNumber)

      setToken({
        id: result.id,
        number: result.tokenNumber,
        department: result.departmentName,
        service: result.serviceName,
        status: result.status,
        createdAt: result.createdAt
      })

    } catch (err) {
      setError(err.message || 'Unable to find token.')
    } finally {
      setLoading(false)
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
      active: false,
      onClick: onGenerateToken || onBack
    },
    {
      label: 'Track Token',
      icon: SearchCheck,
      active: true,
      onClick: () => {}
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
      breadcrumb="Citizen Services / Track Token"
      pageTitle="Track Your Token"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
      unreadNotificationCount={notificationCount}
      onNotificationsClick={onNotifications}
    >

      <div className="form-panel-centered">

        <div className="page-hero-header">
          <div>
            <h1>Track Your Token</h1>
            <p>Monitor your queue status and service progress.</p>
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

          <form className="form-stack" onSubmit={handleSearch} noValidate>

            <div className="form-group">
              <label htmlFor="tokenNumber">
                Enter Your Token Number
              </label>

              <input
                id="tokenNumber"
                className="form-control"
                type="text"
                placeholder="Example: D1-S1-20261213-0001"
                value={tokenNumber}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'track-token-error' : undefined}
                onChange={(e) => {
                  setTokenNumber(e.target.value)
                  if (error) setError('')
                }}
              />
              {error && (
                <div
                  id="track-token-error"
                  className="alert-banner alert-error"
                  role="alert"
                  style={{ marginTop: 10, marginBottom: 0 }}
                >
                  <span className="alert-banner-content">
                    <AlertCircle size={16} aria-hidden="true" />
                    <span>{error}</span>
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? (
                <Loader2 size={17} className="spin-icon" aria-hidden="true" />
              ) : (
                <SearchCheck size={17} aria-hidden="true" />
              )}
              {loading ? 'Searching...' : 'Search Token'}
            </button>

          </form>

          {token && (
            <div
              className="token-result token-result-banner"
              style={{ marginTop: 24 }}
            >

              <div
                style={{
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  fontWeight: 600
                }}
              >
                Your Token Number
              </div>

              <div className="token-number-display">
                {token.number}
              </div>

              <div style={{ marginBottom: 14 }}>
                <StatusBadge status={token.status || 'Waiting'} />
              </div>

              <div className="token-details-grid">

                <div className="token-detail-cell">
                  <span>Department</span>
                  <strong>{token.department}</strong>
                </div>

                <div className="token-detail-cell">
                  <span>Service</span>
                  <strong>{token.service}</strong>
                </div>

                <div className="token-detail-cell">
                  <span>Status</span>
                  <strong>{token.status || 'Waiting'}</strong>
                </div>

                <div className="token-detail-cell">
                  <span>Generated On</span>
                  <strong>
                    {token.createdAt
                      ? new Date(token.createdAt).toLocaleString()
                      : 'Not available'}
                  </strong>
                </div>

              </div>

              <QueueProgress status={token.status || 'Waiting'} />

              <p
                style={{
                  marginTop: 14,
                  fontSize: 13.5,
                  color: 'var(--text-muted)'
                }}
              >
                Your token details were retrieved successfully.
              </p>

            </div>
          )}

          {!token && !loading && !error && (
            <div style={{ marginTop: 24 }}>
              <EmptyState
                icon={Ticket}
                title="Track Your Token"
                message="Enter your generated token number above to check its current status."
              />
            </div>
          )}

        </div>
      </div>

    </PortalLayout>
  )
}

export default TrackToken
