import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Loader2,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Ticket,
  UserCog
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/toastStore'
import {
  callNextQueueToken,
  callSpecificQueueToken,
  completeQueueTokenService,
  getCounterQueue,
  recallQueueToken,
  skipQueueToken,
  startQueueTokenService
} from '../services/api'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function StaffQueue({
  staffMembers = [],
  activeStaff = null,
  onSelectStaff,
  onBack,
  onLogout,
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
      setError(err.message || 'Failed to load waiting queue.')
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
          setError(err.message || 'Failed to load waiting queue.')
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
  const waitingTokens = queueData?.waitingTokens || []
  const skippedTokens = queueData?.skippedTokens || []
  const stats = queueData?.stats || {
    waitingCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    skippedCount: 0
  }

  async function runAction(actionFn, successTitle, fallbackMsg) {
    if (!counterId) {
      showToast({
        type: 'warning',
        title: 'No Counter Assigned',
        message: 'Assign a service counter to this staff member before managing tokens.'
      })
      return
    }

    try {
      setActionLoading(true)
      setError('')
      const res = await actionFn()
      await loadQueue(true)
      showToast({
        type: 'success',
        title: successTitle,
        message: res?.message || fallbackMsg
      })
    } catch (err) {
      const msg = err.message || 'Unable to update token status.'
      setError(msg)
      showToast({
        type: 'error',
        title: 'Queue Action Failed',
        message: msg
      })
    } finally {
      setActionLoading(false)
    }
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: false, onClick: onBack },
    {
      label: 'Waiting Queue',
      icon: ClipboardList,
      active: true,
      badge: stats.waitingCount > 0 ? stats.waitingCount : null,
      onClick: () => {}
    }
  ]

  return (
    <PortalLayout
      roleLabel="Counter Staff"
      roleIcon={UserCog}
      breadcrumb="Service Counter / Queue Management"
      pageTitle="Staff Queue Management"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Staff Queue Management</h1>
          <p>Manage waiting citizens assigned to your counter&apos;s department and services.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Staff Dashboard
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!counterId || loading || actionLoading}
            onClick={() => loadQueue()}
          >
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!counterId || loading || actionLoading}
            onClick={() =>
              runAction(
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
            Call Next
          </button>
        </div>
      </div>

      {/* Staff Profile & Counter Bar */}
      <div className="surface-panel" style={{ marginBottom: 20 }}>
        <div className="panel-header" style={{ marginBottom: 14 }}>
          <h2>
            <UserCog size={18} style={{ color: 'var(--teal-400)' }} />
            Active Counter Details
          </h2>

          {staffMembers.length > 0 && onSelectStaff && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label
                htmlFor="queue-staff-select"
                style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}
              >
                Staff Profile:
              </label>
              <select
                id="queue-staff-select"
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
            title="No Staff Available"
            message="No staff members available. Configure staff and counter assignments in Admin Dashboard."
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

      {/* Queue Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Waiting Tokens</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 48, height: 28 }} /> : <AnimatedCounter value={stats.waitingCount} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <Clock size={20} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Current Token</div>
            <div
              className="stat-card-value"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: currentToken ? 19 : 26,
                color: currentToken ? 'var(--teal-300)' : 'var(--text-muted)'
              }}
            >
              {loading ? <span className="skeleton-line" style={{ width: 88, height: 26 }} /> : (currentToken ? currentToken.tokenNumber : '—')}
            </div>
          </div>
          <div className="stat-card-icon">
            <Ticket size={20} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Completed Tokens</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 48, height: 28 }} /> : <AnimatedCounter value={stats.completedCount} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <CheckCircle2 size={20} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Skipped Tokens</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 48, height: 28 }} /> : <AnimatedCounter value={stats.skippedCount} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <SkipForward size={20} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Current Token Card */}
      <div className="surface-panel highlight-border" style={{ marginBottom: 22 }}>
        <div className="panel-header">
          <h2>
            <Ticket size={19} style={{ color: 'var(--teal-400)' }} />
            Current Token
          </h2>
          {currentToken && <StatusBadge status={currentToken.status} />}
        </div>

        {loading ? (
          <div className="loading-state-box" role="status" aria-live="polite">
            <Loader2 size={18} className="spin-icon" aria-hidden="true" />
            <span>Loading current token...</span>
          </div>
        ) : !counterId ? (
          <EmptyState
            icon={UserCog}
            title="No Counter Assigned"
            message="Assign a counter to this staff member in Admin → Staff Management to call and serve citizens."
          />
        ) : currentToken ? (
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
                        runAction(
                          () => startQueueTokenService(currentToken.id, counterId),
                          'Service Started',
                          `Service started for ${currentToken.tokenNumber}.`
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
                        runAction(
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
                      runAction(
                        () => completeQueueTokenService(currentToken.id, counterId),
                        'Service Completed',
                        `Completed token ${currentToken.tokenNumber}.`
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
                    runAction(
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
              <div className="token-detail-cell">
                <span>Generated Time</span>
                <strong>{formatDateTime(currentToken.createdAt)}</strong>
              </div>
              <div className="token-detail-cell">
                <span>Called Time</span>
                <strong>{formatDateTime(currentToken.calledAt)}</strong>
              </div>
            </div>

            <QueueProgress status={currentToken.status} />
          </div>
        ) : (
          <EmptyState
            icon={Ticket}
            title="No Active Token at Counter"
            message="Click Call Next to assign and call the oldest waiting token for this department."
            actionLabel="Call Next"
            onAction={() =>
              runAction(
                () => callNextQueueToken(counterId),
                'Token Called',
                'Next waiting token called.'
              )
            }
          />
        )}
      </div>

      {/* Waiting Queue Table */}
      <div className="surface-panel" style={{ marginBottom: 22 }}>
        <div className="panel-header">
          <h2>
            <ClipboardList size={18} style={{ color: 'var(--teal-400)' }} />
            Waiting Queue ({activeStaff?.department || 'Department'})
          </h2>
          <span className="sidebar-badge">{waitingTokens.length} waiting</span>
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)' }}>
            <Loader2 size={18} className="spin-icon" />
            <span>Loading waiting queue...</span>
          </div>
        ) : !counterId ? (
          <EmptyState
            icon={ClipboardList}
            title="Counter Required"
            message="Select or assign a counter to view its department waiting queue."
          />
        ) : waitingTokens.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No Waiting Tokens"
            message={`There are no waiting tokens for ${activeStaff?.department || 'this department'}.`}
          />
        ) : (
          <div className="table-responsive">
            <table className="staff-table">
              <thead>
                <tr>
                  <th scope="col">Queue #</th>
                  <th scope="col">Token Number</th>
                  <th scope="col">Citizen Details</th>
                  <th scope="col">Department</th>
                  <th scope="col">Service</th>
                  <th scope="col">Generated Time</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {waitingTokens.map((token, index) => (
                  <tr key={token.id}>
                    <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{index + 1}</td>
                    <td>
                      <span className="emp-id-badge">{token.tokenNumber}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {token.citizenName || 'Citizen'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {token.citizenMobile || token.citizenEmail || '—'}
                      </div>
                    </td>
                    <td>{token.departmentName}</td>
                    <td>{token.serviceName}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                      {formatDateTime(token.createdAt)}
                    </td>
                    <td>
                      <StatusBadge status={token.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={actionLoading}
                          onClick={() =>
                            runAction(
                              () => callSpecificQueueToken(token.id, counterId),
                              'Token Called',
                              `Token ${token.tokenNumber} called to ${activeStaff?.assignedCounter}.`
                            )
                          }
                        >
                          <BellRing size={13} />
                          Call
                        </button>
                        <button
                          type="button"
                          className="btn btn-warning btn-sm"
                          disabled={actionLoading}
                          onClick={() =>
                            runAction(
                              () => skipQueueToken(token.id, counterId),
                              'Token Skipped',
                              `Token ${token.tokenNumber} skipped.`
                            )
                          }
                        >
                          <SkipForward size={13} />
                          Skip
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Skipped Tokens (Recall Support) */}
      {counterId && skippedTokens.length > 0 && (
        <div className="surface-panel">
          <div className="panel-header">
            <h2>
              <SkipForward size={18} style={{ color: '#fda4af' }} />
              Skipped Tokens
            </h2>
            <span className="sidebar-badge">{skippedTokens.length} skipped</span>
          </div>

          <div className="table-responsive">
            <table className="staff-table">
              <thead>
                <tr>
                  <th scope="col">Token Number</th>
                  <th scope="col">Citizen Details</th>
                  <th scope="col">Department</th>
                  <th scope="col">Service</th>
                  <th scope="col">Generated Time</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {skippedTokens.map((token) => (
                  <tr key={token.id}>
                    <td>
                      <span className="emp-id-badge">{token.tokenNumber}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {token.citizenName || 'Citizen'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {token.citizenMobile || '—'}
                      </div>
                    </td>
                    <td>{token.departmentName}</td>
                    <td>{token.serviceName}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                      {formatDateTime(token.createdAt)}
                    </td>
                    <td>
                      <StatusBadge status={token.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={actionLoading}
                        onClick={() =>
                          runAction(
                            () => recallQueueToken(token.id, counterId),
                            'Token Recalled',
                            `Recalled skipped token ${token.tokenNumber}.`
                          )
                        }
                      >
                        <RotateCcw size={13} />
                        Recall
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PortalLayout>
  )
}

export default StaffQueue
