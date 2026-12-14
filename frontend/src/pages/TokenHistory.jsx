
import { useState, useEffect } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  History,
  LayoutDashboard,
  Loader2,
  PlusCircle,
  RefreshCw,
  SearchCheck,
  UserCheck
} from 'lucide-react'

import PortalLayout from '../components/PortalLayout'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import EmptyState from '../components/EmptyState'
import { getTokenHistory } from '../services/api'

function TokenHistory({
  currentUser,
  onBack,
  onLogout,
  onGenerateToken,
  onTrackToken,
  onNotifications,
  onHome,
  notificationCount = 0
}) {
  const [filterDept, setFilterDept] = useState('All')
  const [historyTokens, setHistoryTokens] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  // Fetch token history from the backend
  useEffect(() => {
    let cancelled = false

    const fetchHistory = async () => {
      if (!currentUser?.id) {
        if (!cancelled) {
          setHistoryTokens([])
          setError('Please log in to view your token history.')
          setLoading(false)
        }
        return
      }

      try {
        setLoading(true)
        setError('')

        const data = await getTokenHistory(currentUser.id)
        if (cancelled) return

        const formattedTokens = data.map((token) => ({
          id: token.id,
          number: token.tokenNumber,
          department: token.departmentName,
          service: token.serviceName,
          status: token.status || 'Waiting',
          createdAt: token.createdAt
        }))

        setHistoryTokens(formattedTokens)
      } catch (err) {
        console.error('Token history error:', err)
        if (!cancelled) {
          setError(err.message || 'Failed to load token history.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchHistory()
    return () => {
      cancelled = true
    }
  }, [currentUser?.id, retryCount])

  const departments = [
    'All',
    ...Array.from(
      new Set(
        historyTokens
          .map((token) => token.department)
          .filter(Boolean)
      )
    )
  ]

  const filteredTokens =
    filterDept === 'All'
      ? historyTokens
      : historyTokens.filter(
          (token) => token.department === filterDept
        )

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
      active: false,
      onClick: onTrackToken || onBack
    },
    {
      label: 'Token History',
      icon: History,
      active: true,
      badge: historyTokens.length > 0 ? historyTokens.length : null,
      onClick: () => {}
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
      breadcrumb="Citizen Services / Token History"
      pageTitle="My Token History"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
      unreadNotificationCount={notificationCount}
      onNotificationsClick={onNotifications}
    >
      <div className="page-hero-header">
        <div>
          <h1>My Token History</h1>
          <p>View all your generated tokens here.</p>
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

      <div className="surface-panel">

        {loading ? (
          <div className="loading-state-box" role="status" aria-live="polite">
            <Loader2 size={18} className="spin-icon" aria-hidden="true" />
            <span>Loading your token history...</span>
          </div>
        ) : error ? (
          <div className="alert-banner alert-error" role="alert">
            <span className="alert-banner-content">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : historyTokens.length === 0 ? (
          <EmptyState
            icon={History}
            title="No Token History"
            message="You have not generated any tokens yet."
            actionLabel={onGenerateToken ? 'Generate Token' : undefined}
            onAction={onGenerateToken}
          />
        ) : (
          <>
            <div className="filter-bar">
              <div className="filter-pills">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    aria-pressed={filterDept === dept}
                    className={`filter-pill ${
                      filterDept === dept ? 'active' : ''
                    }`}
                    onClick={() => setFilterDept(dept)}
                  >
                    {dept}
                  </button>
                ))}
              </div>

              <span
                style={{
                  fontSize: 13,
                  color: 'var(--text-muted)'
                }}
              >
                Showing {filteredTokens.length} of {historyTokens.length} tokens
              </span>
            </div>

            {filteredTokens.length === 0 ? (
              <EmptyState
                icon={History}
                title="No matching tokens"
                message={`No tokens found under ${filterDept}.`}
                actionLabel="Show All"
                onAction={() => setFilterDept('All')}
              />
            ) : (
              <div className="token-cards-grid">
                {filteredTokens.map((token) => (
                  <div className="token-card-item" key={token.id}>
                    <div className="token-card-top">
                      <span className="token-card-code">
                        {token.number}
                      </span>

                      <StatusBadge status={token.status} />
                    </div>

                    <div className="token-card-meta">
                      <div>
                        <span>Department:</span> {token.department}
                      </div>

                      <div>
                        <span>Service:</span> {token.service}
                      </div>

                      <div>
                        <span>Status:</span> {token.status}
                      </div>

                      <div>
                        <span>Date:</span>{' '}
                        {token.createdAt
                          ? new Date(token.createdAt).toLocaleString()
                          : 'Not available'}
                      </div>
                    </div>

                    <QueueProgress status={token.status} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </PortalLayout>
  )
}

export default TokenHistory
