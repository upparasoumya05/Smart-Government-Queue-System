import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Loader2,
  MonitorCheck,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Ticket,
  UserCog
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import EmptyState from '../components/EmptyState'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import { useToast } from '../components/toastStore'
import {
  callNextQueueToken,
  completeQueueTokenService,
  getCounterQueue,
  recallQueueToken,
  skipQueueToken,
  startQueueTokenService
} from '../services/api'

function StaffDashboard({
  staffMembers = [],
  activeStaff = null,
  onSelectStaff,
  onLogout,
  onViewQueue,
  onHome
}) {
  const { showToast } = useToast()

  const [queueData, setQueueData] = useState(null)
  const [fetchedCounterId, setFetchedCounterId] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  const counterId = activeStaff?.assignedCounterId || null
  const loading = refreshing || (Boolean(counterId) && fetchedCounterId !== counterId && !error)

  const loadQueue = useCallback(async (silent = false) => {
    if (!counterId) {
      setQueueData(null)
      setError('')
      setFetchedCounterId(null)
      return
    }

    try {
      if (!silent) setRefreshing(true)
      setError('')
      const data = await getCounterQueue(counterId)
      setQueueData(data)
      setFetchedCounterId(counterId)
    } catch (err) {
      setError(err.message || 'Failed to load staff counter queue.')
      setFetchedCounterId(counterId)
    } finally {
      if (!silent) setRefreshing(false)
    }
  }, [counterId])

  useEffect(() => {
    if (!counterId) return
    let cancelled = false

    async function fetchInitial() {
      try {
        const data = await getCounterQueue(counterId)
        if (!cancelled) {
          setQueueData(data)
          setError('')
          setFetchedCounterId(counterId)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load staff counter queue.')
          setFetchedCounterId(counterId)
        }
      }
    }

    fetchInitial()
    return () => {
      cancelled = true
    }
  }, [counterId])

  const currentToken = queueData?.currentToken || null
  const stats = queueData?.stats || {
    waitingCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    skippedCount: 0
  }

  async function runQueueAction(actionFn, successTitle, fallbackSuccessMsg) {
    if (!counterId) {
      showToast({
        type: 'warning',
        title: 'No Counter Assigned',
        message: 'Assign a service counter to this staff member before managing the queue.'
      })
      return
    }

    try {
      setActionLoading(true)
      setError('')
      const result = await actionFn()
      await loadQueue(true)
      showToast({
        type: 'success',
        title: successTitle,
        message: result?.message || fallbackSuccessMsg
      })
    } catch (err) {
      const msg = err.message || 'Queue action failed.'
      setError(msg)
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: msg
      })
    } finally {
      setActionLoading(false)
    }
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: true, onClick: () => {} },
    {
      label: 'Waiting Queue',
      icon: ClipboardList,
      active: false,
      badge: stats.waitingCount > 0 ? stats.waitingCount : null,
      onClick: onViewQueue
    }
  ]

  return (
    <PortalLayout
      roleLabel="Counter Staff"
      roleIcon={UserCog}
      breadcrumb="Service Counter Operations"
      pageTitle="Staff Dashboard"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Staff Dashboard</h1>
          <p>Manage your assigned service counter and live citizen queue.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => loadQueue()}
            disabled={!counterId || loading || actionLoading}
          >
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            Refresh
          </button>
          <button type="button" className="btn btn-secondary" onClick={onViewQueue}>
            <ClipboardList size={16} />
            View Queue
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!counterId || actionLoading || loading}
            onClick={() =>
              runQueueAction(
                () => callNextQueueToken(counterId),
                'Token Called',
                'Next waiting token called.'
              )
            }
          >
            {actionLoading ? (
              <Loader2 size={16} className="spin-icon" />
            ) : (
              <BellRing size={16} />
            )}
            Call Next Token
          </button>
        </div>
      </div>

      {/* Staff Identity & Counter Profile Bar */}
      <div className="surface-panel highlight-border" style={{ marginBottom: 22 }}>
        <div className="panel-header" style={{ marginBottom: 14 }}>
          <h2>
            <UserCog size={18} style={{ color: 'var(--teal-400)' }} />
            Staff Counter Assignment
          </h2>

          {staffMembers.length > 0 && onSelectStaff && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label
                htmlFor="staff-profile-select"
                style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}
              >
                Active Staff:
              </label>
              <select
                id="staff-profile-select"
                className="form-control search-input-flex"
                style={{ width: 'auto', maxWidth: '100%', padding: '8px 12px', fontSize: 13 }}
                value={activeStaff?.id || ''}
                onChange={(e) => onSelectStaff(Number(e.target.value))}
              >
                {staffMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName} ({member.employeeId}) — {member.assignedCounter || 'Unassigned'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {activeStaff ? (
          <div className="detail-grid" style={{ marginBottom: 0 }}>
            <div className="detail-box">
              <span>Staff Name</span>
              <strong>{activeStaff.fullName}</strong>
            </div>
            <div className="detail-box">
              <span>Employee ID</span>
              <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--teal-300)' }}>
                {activeStaff.employeeId}
              </strong>
            </div>
            <div className="detail-box">
              <span>Assigned Department</span>
              <strong>{activeStaff.department || 'Not Assigned'}</strong>
            </div>
            <div className="detail-box">
              <span>Assigned Counter</span>
              <strong style={{ color: activeStaff.assignedCounter ? 'var(--teal-300)' : '#fcd34d' }}>
                {activeStaff.assignedCounter || 'Not Assigned'}
              </strong>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={UserCog}
            title="No Staff Profiles Found"
            message="No staff members found in the database. Add staff and assign a counter in Admin → Staff Management."
          />
        )}
      </div>

      {error && (
        <div className="alert-banner alert-error" role="alert">
          <span className="alert-banner-content">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </span>
        </div>
      )}

      {/* Queue Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Total Waiting Tokens</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 52, height: 28 }} /> : <AnimatedCounter value={stats.waitingCount} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <Clock size={21} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Currently Serving Token</div>
            <div
              className="stat-card-value"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: currentToken ? 20 : 26,
                color: currentToken ? 'var(--teal-300)' : 'var(--text-muted)'
              }}
            >
              {loading ? <span className="skeleton-line" style={{ width: 96, height: 26 }} /> : (currentToken ? currentToken.tokenNumber : '—')}
            </div>
          </div>
          <div className="stat-card-icon">
            <Ticket size={21} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Completed Tokens</div>
            <div className="stat-card-value">
              <AnimatedCounter value={stats.completedCount} />
            </div>
          </div>
          <div className="stat-card-icon">
            <CheckCircle2 size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Skipped Tokens</div>
            <div className="stat-card-value">
              <AnimatedCounter value={stats.skippedCount} />
            </div>
          </div>
          <div className="stat-card-icon">
            <SkipForward size={21} />
          </div>
        </div>
      </div>

      {/* Currently Serving Token Card */}
      <div className="surface-panel highlight-border" style={{ marginBottom: 24 }}>
        <div className="panel-header">
          <h2>
            <Ticket size={19} style={{ color: 'var(--teal-400)' }} />
            Currently Serving Token
          </h2>
          {currentToken && <StatusBadge status={currentToken.status} />}
        </div>

        {loading ? (
          <div className="loading-state-box" role="status" aria-live="polite">
            <Loader2 size={18} className="spin-icon" aria-hidden="true" />
            <span>Loading counter queue...</span>
          </div>
        ) : !counterId ? (
          <EmptyState
            icon={UserCog}
            title="No Counter Assigned"
            message="This staff member does not have an assigned service counter yet. Assign a counter in Admin → Staff Management to call and serve tokens."
          />
        ) : currentToken ? (
          <>
            <div className="token-result" style={{ marginTop: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div className="token-number-display" style={{ margin: 0, fontSize: 32 }}>
                  {currentToken.tokenNumber}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {currentToken.status === 'Called' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={actionLoading}
                        onClick={() =>
                          runQueueAction(
                            () => startQueueTokenService(currentToken.id, counterId),
                            'Service Started',
                            `Started service for ${currentToken.tokenNumber}.`
                          )
                        }
                      >
                        <PlayCircle size={15} />
                        Start Service
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={actionLoading}
                        onClick={() =>
                          runQueueAction(
                            () => recallQueueToken(currentToken.id, counterId),
                            'Token Recalled',
                            `Recalled token ${currentToken.tokenNumber}.`
                          )
                        }
                      >
                        <RotateCcw size={15} />
                        Recall
                      </button>
                    </>
                  )}

                  {currentToken.status === 'In Progress' && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={actionLoading}
                      onClick={() =>
                        runQueueAction(
                          () => completeQueueTokenService(currentToken.id, counterId),
                          'Service Completed',
                          `Completed service for ${currentToken.tokenNumber}.`
                        )
                      }
                    >
                      <CheckCircle2 size={15} />
                      Complete
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-warning btn-sm"
                    disabled={actionLoading}
                    onClick={() =>
                      runQueueAction(
                        () => skipQueueToken(currentToken.id, counterId),
                        'Token Skipped',
                        `Skipped token ${currentToken.tokenNumber}.`
                      )
                    }
                  >
                    <SkipForward size={15} />
                    Skip
                  </button>
                </div>
              </div>

              <div className="token-details-grid">
                <div className="token-detail-cell">
                  <span>Citizen</span>
                  <strong>{currentToken.citizenName || 'Citizen'}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Mobile</span>
                  <strong>{currentToken.citizenMobile || '—'}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Department</span>
                  <strong>{currentToken.departmentName}</strong>
                </div>
                <div className="token-detail-cell">
                  <span>Service</span>
                  <strong>{currentToken.serviceName}</strong>
                </div>
              </div>

              <QueueProgress status={currentToken.status} />
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              No token called yet. Click Call Next Token to call the oldest waiting citizen.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={actionLoading}
              onClick={() =>
                runQueueAction(
                  () => callNextQueueToken(counterId),
                  'Token Called',
                  'Next waiting token called.'
                )
              }
            >
              <BellRing size={15} />
              Call Next Token
            </button>
          </div>
        )}
      </div>

      {/* Quick Navigation Cards */}
      <div className="service-cards" style={{ marginTop: 0 }}>
        <div className="service-card">
          <div className="service-card-icon">
            <MonitorCheck size={22} />
          </div>
          <h3>Assigned Counter</h3>
          <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--teal-300)' }}>
            {activeStaff?.assignedCounter || 'Not Assigned'}
          </p>
          <StatusBadge status={counterId ? 'Active' : 'Waiting'} />
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <Building2 size={22} />
          </div>
          <h3>Assigned Department</h3>
          <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
            {activeStaff?.department || 'Not Assigned'}
          </p>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Employee ID: {activeStaff?.employeeId || '—'}
          </span>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <ClipboardList size={22} />
          </div>
          <h3>Waiting Queue</h3>
          <p>View citizens waiting for service in queue order.</p>
          <button type="button" className="btn btn-secondary" onClick={onViewQueue}>
            View Queue
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </PortalLayout>
  )
}

export default StaffDashboard
