import { useState } from 'react'
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  History,
  LayoutDashboard,
  Loader2,
  MapPin,
  Megaphone,
  PlayCircle,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  SearchCheck,
  SkipForward,
  Ticket,
  UserCheck
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import EmptyState from '../components/EmptyState'

const TYPE_META = {
  TOKEN_GENERATED: { label: 'Token Generated', icon: Ticket, tone: '' },
  TOKEN_CALLED: { label: 'Called to Counter', icon: Megaphone, tone: 'info' },
  SERVICE_STARTED: { label: 'Service Started', icon: PlayCircle, tone: '' },
  SERVICE_COMPLETED: { label: 'Service Completed', icon: CheckCircle2, tone: 'success' },
  TOKEN_SKIPPED: { label: 'Token Skipped', icon: SkipForward, tone: 'warning' },
  TOKEN_RECALLED: { label: 'Token Recalled', icon: RotateCcw, tone: 'info' }
}

function formatDateTime(value) {
  if (!value) return 'Just now'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function Notifications({
  notifications = [],
  unreadCount = 0,
  currentUser = null,
  loading = false,
  onRefresh,
  onMarkAsRead,
  onMarkAllAsRead,
  onBack,
  onLogout,
  onGenerateToken,
  onTrackToken,
  onHistory,
  onHome,
  tokenCount = 0
}) {
  const [filterMode, setFilterMode] = useState('All')
  const [markingId, setMarkingId] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)

  const resolvedUnreadCount =
    typeof unreadCount === 'number'
      ? unreadCount
      : notifications.filter((item) => !item.isRead).length

  const readCount = Math.max(0, notifications.length - resolvedUnreadCount)

  const filteredNotifications = notifications.filter((item) => {
    if (filterMode === 'Unread') return !item.isRead
    if (filterMode === 'Read') return Boolean(item.isRead)
    return true
  })

  async function handleMarkSingle(id) {
    if (!onMarkAsRead || markingId != null) return
    try {
      setMarkingId(id)
      await onMarkAsRead(id)
    } finally {
      setMarkingId(null)
    }
  }

  async function handleMarkAll() {
    if (!onMarkAllAsRead || markingAll || resolvedUnreadCount === 0) return
    try {
      setMarkingAll(true)
      await onMarkAllAsRead()
    } finally {
      setMarkingAll(false)
    }
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: false, onClick: onBack },
    { label: 'Generate Token', icon: PlusCircle, active: false, onClick: onGenerateToken || onBack },
    { label: 'Track Token', icon: SearchCheck, active: false, onClick: onTrackToken || onBack },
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
      active: true,
      badge: resolvedUnreadCount > 0 ? resolvedUnreadCount : null,
      onClick: () => {}
    }
  ]

  return (
    <PortalLayout
      roleLabel="Citizen Portal"
      roleIcon={UserCheck}
      breadcrumb="Citizen Services / Notifications"
      pageTitle="Notifications"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
      unreadNotificationCount={resolvedUnreadCount}
      onNotificationsClick={() => {
        if (onRefresh) onRefresh()
      }}
    >
      <div className="form-panel-centered">
        <div className="page-hero-header">
          <div>
            <h1>Notifications</h1>
            <p>Track token generation, counter calls, service updates, and queue alerts.</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {onRefresh && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onRefresh}
                disabled={loading || !currentUser?.id}
              >
                <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            )}

            {onMarkAllAsRead && resolvedUnreadCount > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleMarkAll}
                disabled={markingAll}
              >
                <CheckCheck size={15} />
                {markingAll ? 'Updating...' : 'Mark All Read'}
              </button>
            )}

            <button type="button" className="btn btn-ghost" onClick={onBack}>
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>
          </div>
        </div>

        <div className="surface-panel">
          {!currentUser?.id ? (
            <EmptyState
              icon={Bell}
              title="Login Required"
              message="Please log in with your citizen account to view your queue notifications."
              actionLabel="Back to Dashboard"
              onAction={onBack}
            />
          ) : loading && notifications.length === 0 ? (
            <div className="loading-state-box" role="status" aria-live="polite">
              <Loader2 size={18} className="spin-icon" aria-hidden="true" />
              <span>Fetching your latest token updates...</span>
            </div>
          ) : (
            <>
              <div className="notification-toolbar">
                <div className="filter-pills">
                  {[
                    { key: 'All', label: `All (${notifications.length})` },
                    { key: 'Unread', label: `Unread (${resolvedUnreadCount})` },
                    { key: 'Read', label: `Read (${readCount})` }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={filterMode === tab.key}
                      className={`filter-pill ${filterMode === tab.key ? 'active' : ''}`}
                      onClick={() => setFilterMode(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {resolvedUnreadCount > 0
                    ? `${resolvedUnreadCount} unread alert${resolvedUnreadCount === 1 ? '' : 's'}`
                    : 'All notifications read'}
                </span>
              </div>

              {notifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="All Caught Up"
                  message="No notifications available yet. Generate a service token to receive live queue alerts."
                  actionLabel={onGenerateToken ? 'Generate Token' : undefined}
                  onAction={onGenerateToken}
                />
              ) : filteredNotifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title={`No ${filterMode} Notifications`}
                  message={`There are no ${filterMode.toLowerCase()} notifications right now.`}
                  actionLabel="Show All"
                  onAction={() => setFilterMode('All')}
                />
              ) : (
                <div className="notification-list">
                  {filteredNotifications.map((notification) => {
                    const meta = TYPE_META[notification.notificationType] || {
                      label: 'Queue Update',
                      icon: BellRing,
                      tone: ''
                    }
                    const TypeIcon = meta.icon
                    const isUnread = !notification.isRead

                    return (
                      <div
                        className={`notification-item ${isUnread ? 'unread' : 'read'}`}
                        key={notification.id}
                      >
                        <div className="notification-icon">
                          <TypeIcon size={19} />
                        </div>

                        <div className="notification-body">
                          <div className="notification-item-header">
                            <div className="notification-title-wrap">
                              {isUnread && (
                                <span
                                  className="notification-unread-dot"
                                  title="Unread notification"
                                />
                              )}
                              <h3 style={{ marginBottom: 0 }}>{notification.title}</h3>
                              <span className={`notification-type-pill ${meta.tone}`}>
                                {meta.label}
                              </span>
                              <span
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  color: isUnread ? 'var(--teal-300)' : 'var(--text-dim)'
                                }}
                              >
                                {isUnread ? '• Unread' : '• Read'}
                              </span>
                            </div>
                          </div>

                          <p style={{ marginTop: 4 }}>{notification.message}</p>

                          <div className="notification-meta-row">
                            {notification.tokenNumber && (
                              <span className="notification-meta-chip">
                                <Ticket size={12} />
                                {notification.tokenNumber}
                              </span>
                            )}

                            {notification.counterName && (
                              <span className="notification-meta-chip">
                                <MapPin size={12} />
                                {notification.counterName}
                              </span>
                            )}

                            {(notification.departmentName || notification.serviceName) && (
                              <span>
                                {[notification.departmentName, notification.serviceName]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </span>
                            )}

                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Clock size={12} />
                              {formatDateTime(notification.createdAt || notification.time)}
                            </span>
                          </div>
                        </div>

                        <div className="notification-actions-col">
                          {isUnread ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleMarkSingle(notification.id)}
                              disabled={markingId === notification.id}
                            >
                              <Check size={14} />
                              {markingId === notification.id ? 'Saving...' : 'Mark as Read'}
                            </button>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 12,
                                color: 'var(--text-dim)'
                              }}
                            >
                              <CheckCheck size={14} style={{ color: 'var(--teal-400)' }} />
                              Seen
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PortalLayout>
  )
}

export default Notifications
