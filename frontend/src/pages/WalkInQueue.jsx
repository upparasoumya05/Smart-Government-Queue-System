import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ClipboardList,
  Eye,
  Headset,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  Search,
  Ticket,
  UserPlus,
  X
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'
import EmptyState from '../components/EmptyState'
import { getReceptionistCounterQueue } from '../services/api'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function WalkInQueue({
  receptionist,
  refreshKey = 0,
  onBack,
  onLogout,
  onGenerateWalkInToken,
  onCitizenAssistance,
  onHome
}) {
  const [queueData, setQueueData] = useState(null)
  const [fetchedKey, setFetchedKey] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [statusFilter, setStatusFilter] = useState('Waiting')
  const [typeFilter, setTypeFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedToken, setSelectedToken] = useState(null)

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
      setError(err.message || 'Failed to load queue.')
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
          setError(err.message || 'Failed to load queue.')
          setFetchedKey(`${counterId}-${refreshKey}`)
        }
      }
    }

    fetchInitial()
    return () => {
      cancelled = true
    }
  }, [counterId, refreshKey])

  const waitingTokens = useMemo(() => queueData?.waitingTokens || [], [queueData])
  const departmentTokens = useMemo(() => queueData?.departmentTokens || [], [queueData])

  // Waiting tab shows oldest-first counter queue; other tabs show department tokens filtered cleanly
  const baseList = statusFilter === 'Waiting' ? waitingTokens : departmentTokens

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return baseList.filter((token) => {
      const matchesStatus =
        statusFilter === 'All' || (token.status || 'Waiting') === statusFilter
      const matchesType =
        typeFilter === 'All' || (token.tokenType || 'Online') === typeFilter
      const matchesQuery =
        !q ||
        (token.tokenNumber || '').toLowerCase().includes(q) ||
        (token.citizenName || '').toLowerCase().includes(q) ||
        (token.citizenMobile || '').toLowerCase().includes(q) ||
        (token.serviceName || '').toLowerCase().includes(q)
      return matchesStatus && matchesType && matchesQuery
    })
  }, [baseList, statusFilter, typeFilter, searchQuery])

  const statuses = ['Waiting', 'Called', 'In Progress', 'Completed', 'Skipped', 'All']
  const types = ['All', 'Walk-in', 'Online', 'Assisted Walk-in']

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: false, onClick: onBack },
    { label: 'Walk-in Token', icon: UserPlus, active: false, onClick: onGenerateWalkInToken || onBack },
    {
      label: 'View Queue',
      icon: ClipboardList,
      active: true,
      badge: waitingTokens.length > 0 ? waitingTokens.length : null,
      onClick: () => {}
    },
    { label: 'Citizen Assistance', icon: Headset, active: false, onClick: onCitizenAssistance || onBack }
  ]

  return (
    <PortalLayout
      roleLabel="Receptionist Desk"
      roleIcon={Headset}
      breadcrumb="Front Desk / Walk-in Queue"
      pageTitle="Counter Queue"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Counter Queue — {receptionist?.counterName || 'Front Desk'}</h1>
          <p>
            View waiting and active tokens for {receptionist?.departmentName || 'your assigned department'}.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadQueue}
            disabled={!counterId || loading}
          >
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            Refresh
          </button>
          {onGenerateWalkInToken && (
            <button type="button" className="btn btn-primary" onClick={onGenerateWalkInToken}>
              <UserPlus size={16} />
              Generate Walk-in Token
            </button>
          )}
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

      <div className="surface-panel">
        <div className="filter-bar" style={{ marginBottom: 14 }}>
          <div className="filter-pills">
            {statuses.map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="search-bar-row">
            <select
              aria-label="Filter by token type"
              className="form-control"
              style={{ width: 'auto', padding: '7px 12px', fontSize: 13 }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              {types.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Token Types' : t}
                </option>
              ))}
            </select>

            <div className="input-wrapper search-input-flex">
              <span className="input-icon">
                <Search size={15} />
              </span>
              <input
                aria-label="Search queue tokens"
                className="form-control with-icon"
                type="text"
                placeholder="Search token, citizen, mobile..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-state-box" role="status" aria-live="polite">
            <Loader2 size={18} className="spin-icon" aria-hidden="true" />
            <span>Loading tokens from MySQL...</span>
          </div>
        ) : !counterId ? (
          <EmptyState
            icon={Headset}
            title="No Assigned Counter"
            message="Assign a counter to this receptionist account in Admin → Staff Management to view its queue."
          />
        ) : filteredTokens.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No Matching Tokens"
            message={`No tokens found for status "${statusFilter}".`}
            actionLabel={statusFilter !== 'All' ? 'Show All Statuses' : onGenerateWalkInToken ? 'Generate Walk-in Token' : undefined}
            onAction={() => {
              if (statusFilter !== 'All') {
                setStatusFilter('All')
                setTypeFilter('All')
                setSearchQuery('')
              } else if (onGenerateWalkInToken) {
                onGenerateWalkInToken()
              }
            }}
          />
        ) : (
          <div className="token-cards-grid">
            {filteredTokens.map((token) => {
              const status = token.status || 'Waiting'
              return (
                <div className="token-card-item" key={token.id}>
                  <div className="token-card-top">
                    <span className="token-card-code">{token.tokenNumber}</span>
                    <StatusBadge status={status} />
                  </div>
                  <div className="token-card-meta">
                    <div><span>Citizen:</span> {token.citizenName || 'Citizen'}</div>
                    <div><span>Mobile:</span> {token.citizenMobile || '—'}</div>
                    <div><span>Department:</span> {token.departmentName}</div>
                    <div><span>Service:</span> {token.serviceName}</div>
                    <div><span>Type:</span> {token.tokenType}</div>
                    <div><span>Generated:</span> {formatDateTime(token.createdAt)}</div>
                  </div>
                  <QueueProgress status={status} />
                  <div className="token-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm btn-full"
                      onClick={() => setSelectedToken(token)}
                    >
                      <Eye size={14} />
                      View Details
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Token Details Modal */}
      {selectedToken && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="token-detail-modal-title"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setSelectedToken(null)
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedToken(null)
          }}
        >
          <div className="modal-dialog-lg">
            <div className="modal-title-bar">
              <h2 id="token-detail-modal-title">
                <Ticket size={19} style={{ color: 'var(--teal-400)' }} />
                Token Details — {selectedToken.tokenNumber}
              </h2>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Close token details"
                onClick={() => setSelectedToken(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <div className="token-number-display" style={{ margin: 0, fontSize: 28 }}>
                {selectedToken.tokenNumber}
              </div>
              <StatusBadge status={selectedToken.status || 'Waiting'} />
            </div>

            <div className="detail-grid">
              <div className="detail-box">
                <span>Citizen Name</span>
                <strong>{selectedToken.citizenName || 'Citizen'}</strong>
              </div>
              <div className="detail-box">
                <span>Mobile Number</span>
                <strong>{selectedToken.citizenMobile || '—'}</strong>
              </div>
              <div className="detail-box">
                <span>Department</span>
                <strong>{selectedToken.departmentName}</strong>
              </div>
              <div className="detail-box">
                <span>Service</span>
                <strong>{selectedToken.serviceName}</strong>
              </div>
              <div className="detail-box">
                <span>Token Type</span>
                <strong>{selectedToken.tokenType}</strong>
              </div>
              <div className="detail-box">
                <span>Assigned Counter</span>
                <strong>{selectedToken.counterName || 'Pending Call'}</strong>
              </div>
              <div className="detail-box">
                <span>Generated Time</span>
                <strong>{formatDateTime(selectedToken.createdAt)}</strong>
              </div>
              <div className="detail-box">
                <span>Called Time</span>
                <strong>{formatDateTime(selectedToken.calledAt)}</strong>
              </div>
            </div>

            <QueueProgress status={selectedToken.status || 'Waiting'} />

            <div className="modal-actions" style={{ marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setSelectedToken(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  )
}

export default WalkInQueue
