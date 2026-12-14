import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Headset,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  Ticket,
  UserPlus
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { getReceptionistCounterQueue } from '../services/api'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function ReceptionistDashboard({
  receptionist,
  refreshKey = 0,
  onLogout,
  onGenerateWalkInToken,
  onViewQueue,
  onCitizenAssistance,
  onHome
}) {
  const [queueData, setQueueData] = useState(null)
  const [fetchedKey, setFetchedKey] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const counterId = receptionist?.counterId || null
  const currentKey = counterId ? `${counterId}-${refreshKey}` : ''
  const loading = refreshing || (Boolean(counterId) && fetchedKey !== currentKey && !error)

  const loadQueue = useCallback(async () => {
    if (!counterId) {
      setQueueData(null)
      setError('')
      setFetchedKey('')
      return
    }

    try {
      setRefreshing(true)
      setError('')
      const data = await getReceptionistCounterQueue(counterId)
      setQueueData(data)
      setFetchedKey(`${counterId}-${refreshKey}`)
    } catch (err) {
      setError(err.message || 'Unable to load assigned counter queue.')
      setFetchedKey(`${counterId}-${refreshKey}`)
    } finally {
      setRefreshing(false)
    }
  }, [counterId, refreshKey])

  useEffect(() => {
    if (!counterId) return
    let cancelled = false

    async function fetchInitial() {
      try {
        const data = await getReceptionistCounterQueue(counterId)
        if (!cancelled) {
          setQueueData(data)
          setError('')
          setFetchedKey(`${counterId}-${refreshKey}`)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load assigned counter queue.')
          setFetchedKey(`${counterId}-${refreshKey}`)
        }
      }
    }

    fetchInitial()
    return () => {
      cancelled = true
    }
  }, [counterId, refreshKey])

  const waitingTokens = queueData?.waitingTokens || []
  const receptionStats = queueData?.receptionStats || {
    totalDepartmentTokens: 0,
    walkInTokens: 0,
    waitingTokens: 0,
    completedTokens: 0
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: true, onClick: () => {} },
    { label: 'Walk-in Token', icon: UserPlus, active: false, onClick: onGenerateWalkInToken },
    {
      label: 'View Queue',
      icon: ClipboardList,
      active: false,
      badge: waitingTokens.length > 0 ? waitingTokens.length : null,
      onClick: onViewQueue
    },
    { label: 'Citizen Assistance', icon: Headset, active: false, onClick: onCitizenAssistance }
  ]

  return (
    <PortalLayout
      roleLabel="Receptionist Desk"
      roleIcon={Headset}
      breadcrumb="Front Desk Operations"
      pageTitle="Receptionist Dashboard"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Receptionist Dashboard</h1>
          <p>Welcome! Manage walk-in citizens and assist with service tokens.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={loadQueue}
            disabled={!counterId || loading}
          >
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onGenerateWalkInToken}
          >
            <UserPlus size={17} />
            Generate Walk-in Token
          </button>
        </div>
      </div>

      {/* Receptionist Profile & Assigned Counter */}
      <div className="surface-panel highlight-border" style={{ marginBottom: 22 }}>
        <div className="panel-header" style={{ marginBottom: 14 }}>
          <h2>
            <Headset size={18} style={{ color: 'var(--teal-400)' }} />
            Receptionist Assignment
          </h2>
          <StatusBadge status={receptionist?.status || 'Active'} />
        </div>

        <div className="detail-grid" style={{ marginBottom: 0 }}>
          <div className="detail-box">
            <span>Receptionist Name</span>
            <strong>{receptionist?.fullName || 'Receptionist'}</strong>
          </div>
          <div className="detail-box">
            <span>Employee ID</span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--teal-300)' }}>
              {receptionist?.employeeId || '—'}
            </strong>
          </div>
          <div className="detail-box">
            <span>Assigned Department</span>
            <strong>{receptionist?.departmentName || 'Not Assigned'}</strong>
          </div>
          <div className="detail-box">
            <span>Assigned Counter</span>
            <strong style={{ color: receptionist?.counterName ? 'var(--teal-300)' : '#fcd34d' }}>
              {receptionist?.counterName || 'Not Assigned'}
            </strong>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-banner alert-error" role="alert">
          <span className="alert-banner-content">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </span>
        </div>
      )}

      {/* Live MySQL Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Walk-in Tokens</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 52, height: 28 }} /> : <AnimatedCounter value={receptionStats.walkInTokens} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <Ticket size={21} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Waiting in Queue</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 52, height: 28 }} /> : <AnimatedCounter value={waitingTokens.length} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <Clock size={21} aria-hidden="true" />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Completed Services</div>
            <div className="stat-card-value">
              {loading ? <span className="skeleton-line" style={{ width: 52, height: 28 }} /> : <AnimatedCounter value={receptionStats.completedTokens} />}
            </div>
          </div>
          <div className="stat-card-icon">
            <CheckCircle2 size={21} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="service-cards" style={{ marginTop: 0, marginBottom: 24 }}>
        <div className="service-card">
          <div className="service-card-icon">
            <UserPlus size={22} />
          </div>
          <h3>Walk-in Token</h3>
          <p>Generate queue tokens for citizens visiting the centre.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onGenerateWalkInToken}
          >
            Generate Walk-in Token
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <ClipboardList size={22} />
          </div>
          <h3>View Queue</h3>
          <p>Check the tokens waiting for service.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onViewQueue}
          >
            View Queue
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <Headset size={22} />
          </div>
          <h3>Citizen Assistance</h3>
          <p>Help citizens select the correct department and service.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCitizenAssistance}
          >
            Assist Citizen
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* Waiting Tokens for Assigned Counter */}
      <div className="surface-panel">
        <div className="panel-header">
          <h2>
            <ClipboardList size={18} style={{ color: 'var(--teal-400)' }} />
            Waiting Tokens — {receptionist?.counterName || 'Assigned Counter'}
          </h2>
          <span className="sidebar-badge">{waitingTokens.length} waiting</span>
        </div>

        {loading ? (
          <div className="loading-state-box" role="status" aria-live="polite">
            <Loader2 size={17} className="spin-icon" aria-hidden="true" />
            <span>Loading waiting queue from database...</span>
          </div>
        ) : !counterId ? (
          <EmptyState
            icon={Headset}
            title="No Counter Assigned"
            message="This receptionist does not have an assigned service counter yet. Ask Admin to assign a counter in Staff Management."
          />
        ) : waitingTokens.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No Waiting Tokens"
            message={`No citizens are currently waiting in ${receptionist?.departmentName || 'this department'}.`}
            actionLabel="Generate Walk-in Token"
            onAction={onGenerateWalkInToken}
          />
        ) : (
          <div className="table-responsive">
            <table className="staff-table">
              <thead>
                <tr>
                  <th scope="col">Queue #</th>
                  <th scope="col">Token Number</th>
                  <th scope="col">Citizen</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">Service</th>
                  <th scope="col">Type</th>
                  <th scope="col">Generated</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {waitingTokens.slice(0, 8).map((token, idx) => (
                  <tr key={token.id}>
                    <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>#{idx + 1}</td>
                    <td>
                      <span className="emp-id-badge">{token.tokenNumber}</span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {token.citizenName || 'Citizen'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>
                      {token.citizenMobile || '—'}
                    </td>
                    <td>{token.serviceName}</td>
                    <td>
                      <span className="role-pill">{token.tokenType}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                      {formatDateTime(token.createdAt)}
                    </td>
                    <td>
                      <StatusBadge status={token.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PortalLayout>
  )
}

export default ReceptionistDashboard
