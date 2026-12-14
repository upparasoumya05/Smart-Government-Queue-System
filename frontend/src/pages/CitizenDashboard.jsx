import {
  Activity,
  ArrowRight,
  Bell,
  History,
  LayoutDashboard,
  PlusCircle,
  SearchCheck,
  Ticket,
  UserCheck
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import StatusBadge from '../components/StatusBadge'
import QueueProgress from '../components/QueueProgress'

function CitizenDashboard({
  onLogout,
  onGenerateToken,
  onTrackToken,
  onHistory,
  onNotifications,
  currentToken = null,
  tokenHistory = [],
  notifications = [],
  unreadNotificationCount,
  onHome
}) {
  const unreadCount =
    typeof unreadNotificationCount === 'number'
      ? unreadNotificationCount
      : notifications.filter((item) => !item.isRead).length

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: true, onClick: () => {} },
    { label: 'Generate Token', icon: PlusCircle, active: false, onClick: onGenerateToken },
    { label: 'Track Token', icon: SearchCheck, active: false, onClick: onTrackToken },
    {
      label: 'Token History',
      icon: History,
      active: false,
      badge: tokenHistory.length > 0 ? tokenHistory.length : null,
      onClick: onHistory
    },
    {
      label: 'Notifications',
      icon: Bell,
      active: false,
      badge: unreadCount > 0 ? unreadCount : null,
      onClick: onNotifications
    }
  ]

  return (
    <PortalLayout
      roleLabel="Citizen Portal"
      roleIcon={UserCheck}
      breadcrumb="Citizen Services"
      pageTitle="Citizen Dashboard"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
      unreadNotificationCount={unreadCount}
      onNotificationsClick={onNotifications}
    >
      <div className="page-hero-header">
        <div>
          <h1>Citizen Dashboard</h1>
          <p>Welcome! Manage your government service tokens here.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onGenerateToken}
        >
          <PlusCircle size={17} />
          Generate Token
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Active Token</div>
            <div className="stat-card-value" style={{ fontFamily: 'var(--font-mono)', color: 'var(--teal-300)' }}>
              {currentToken ? currentToken.number : '—'}
            </div>
          </div>
          <div className="stat-card-icon">
            <Ticket size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Tokens Generated</div>
            <div className="stat-card-value">
              <AnimatedCounter value={tokenHistory.length} />
            </div>
          </div>
          <div className="stat-card-icon">
            <History size={21} />
          </div>
        </div>

        <button
          type="button"
          className="stat-card stat-card-interactive"
          onClick={onNotifications}
          aria-label={`View Notifications (${unreadCount} unread)`}
        >
          <div>
            <div className="stat-card-label">Unread Notifications</div>
            <div className="stat-card-value">
              <AnimatedCounter value={unreadCount} />
            </div>
            {notifications.length > 0 && (
              <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                {notifications.length} total
              </div>
            )}
          </div>
          <div className="stat-card-icon">
            <Bell size={21} aria-hidden="true" />
          </div>
        </button>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Queue Status</div>
            <div className="stat-card-value" style={{ fontSize: 'inherit', lineHeight: 1.2, marginTop: 6 }}>
              <StatusBadge status={currentToken ? (currentToken.status || 'Waiting') : 'Active'} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Activity size={21} aria-hidden="true" />
          </div>
        </div>
      </div>

      {currentToken && (
        <div className="surface-panel highlight-border" style={{ marginBottom: 26 }}>
          <div className="panel-header">
            <h2>
              <Ticket size={19} style={{ color: 'var(--teal-400)' }} />
              Current Active Token: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--teal-300)' }}>{currentToken.number}</span>
            </h2>
            <StatusBadge status={currentToken.status || 'Waiting'} />
          </div>
          <div className="token-details-grid" style={{ marginTop: 0 }}>
            <div className="token-detail-cell">
              <span>Department</span>
              <strong>{currentToken.department}</strong>
            </div>
            <div className="token-detail-cell">
              <span>Service</span>
              <strong>{currentToken.service}</strong>
            </div>
          </div>
          <QueueProgress status={currentToken.status || 'Waiting'} />
        </div>
      )}

      <div className="service-cards" style={{ marginTop: 0 }}>
        <div className="service-card">
          <div className="service-card-icon">
            <PlusCircle size={22} />
          </div>
          <h3>Generate Token</h3>
          <p>Generate a token for government services.</p>
          <button type="button" className="btn btn-primary" onClick={onGenerateToken}>
            Generate Token
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <SearchCheck size={22} />
          </div>
          <h3>Track Token</h3>
          <p>Check your current queue position.</p>
          <button type="button" className="btn btn-secondary" onClick={onTrackToken}>
            Track Token
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <History size={22} />
          </div>
          <h3>Token History</h3>
          <p>View your previous service tokens.</p>
          <button type="button" className="btn btn-secondary" onClick={onHistory}>
            View History
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <Bell size={22} />
          </div>
          <h3>Notifications</h3>
          <p>Check updates about your tokens.</p>
          <button type="button" className="btn btn-secondary" onClick={onNotifications}>
            View Notifications
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </PortalLayout>
  )
}

export default CitizenDashboard
