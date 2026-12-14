import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CheckCircle2,
  Clock,
  Layers,
  LayoutDashboard,
  Monitor,
  PlayCircle,
  RefreshCw,
  Shield,
  SkipForward,
  Ticket,
  UserCheck,
  Users
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import { getAdminDashboardSummary } from '../services/api'

function AdminDashboard({
  onLogout,
  onManageCounters,
  onManageStaff,
  onManageDepartments,
  onViewReports,
  counters = [],
  staffMembers = [],
  departments = [],
  onHome
}) {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getAdminDashboardSummary()
      setSummary(data)
    } catch (err) {
      console.error('Admin dashboard summary error:', err)
      setError(err.message || 'Unable to load dashboard metrics from MySQL.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const loadInitialSummary = async () => {
      try {
        const data = await getAdminDashboardSummary()
        if (!cancelled) {
          setSummary(data)
          setError('')
        }
      } catch (err) {
        console.error('Admin dashboard summary error:', err)
        if (!cancelled) {
          setError(err.message || 'Unable to load dashboard metrics from MySQL.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInitialSummary()
    return () => {
      cancelled = true
    }
  }, [])

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: true, onClick: () => {} },
    {
      label: 'Counter Management',
      icon: Monitor,
      active: false,
      badge: summary ? summary.totalCounters : counters.length > 0 ? counters.length : null,
      onClick: onManageCounters
    },
    {
      label: 'Staff Management',
      icon: Users,
      active: false,
      badge: summary ? summary.totalStaff : staffMembers.length > 0 ? staffMembers.length : null,
      onClick: onManageStaff
    },
    {
      label: 'Department Management',
      icon: Building2,
      active: false,
      badge: summary ? summary.totalDepartments : departments.length > 0 ? departments.length : null,
      onClick: onManageDepartments
    },
    {
      label: 'Queue Reports',
      icon: BarChart3,
      active: false,
      badge: summary && summary.totalTokens > 0 ? summary.totalTokens : null,
      onClick: onViewReports
    }
  ]

  return (
    <PortalLayout
      brandTitle="SmartQueue Admin"
      roleLabel="Administrator"
      roleIcon={Shield}
      breadcrumb="Administration Console"
      pageTitle="Admin Dashboard"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Real-time system overview, resource counts, and queue token metrics from MySQL.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={fetchSummary}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onViewReports}
          >
            <BarChart3 size={17} />
            Queue Reports
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onManageCounters}
          >
            <Monitor size={17} />
            Manage Counters
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-banner alert-error" role="alert">
          <span className="alert-banner-content">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchSummary}>
            Retry
          </button>
        </div>
      )}

      {loading && !summary ? (
        <div className="reports-stats-grid" style={{ marginBottom: 24 }} aria-label="Loading dashboard metrics">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="stat-card" key={`skel-${index}`}>
              <div style={{ width: '100%' }}>
                <span className="skeleton-line" style={{ width: '65%', height: 12, marginBottom: 10 }} />
                <span className="skeleton-line" style={{ width: '42%', height: 28 }} />
              </div>
            </div>
          ))}
        </div>
      ) : summary ? (
        <>
          {/* Infrastructure & Registered Users (5 KPIs) */}
          <div className="reports-stats-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div>
                <div className="stat-card-label">Registered Citizens</div>
                <div className="stat-card-value" style={{ color: 'var(--teal-300)' }}>
                  <AnimatedCounter value={summary.totalCitizens ?? 0} />
                </div>
              </div>
              <div className="stat-card-icon">
                <UserCheck size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Total Staff</div>
                <div className="stat-card-value">
                  <AnimatedCounter value={summary.totalStaff ?? 0} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                  {summary.activeStaff ?? 0} active
                </div>
              </div>
              <div className="stat-card-icon">
                <Users size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Departments</div>
                <div className="stat-card-value">
                  <AnimatedCounter value={summary.totalDepartments ?? 0} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                  {summary.activeDepartments ?? 0} active
                </div>
              </div>
              <div className="stat-card-icon">
                <Building2 size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Services</div>
                <div className="stat-card-value">
                  <AnimatedCounter value={summary.totalServices ?? 0} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                  {summary.activeServices ?? 0} active
                </div>
              </div>
              <div className="stat-card-icon">
                <Layers size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Counters</div>
                <div className="stat-card-value">
                  <AnimatedCounter value={summary.totalCounters ?? 0} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                  {summary.activeCounters ?? 0} active
                </div>
              </div>
              <div className="stat-card-icon">
                <Monitor size={20} />
              </div>
            </div>
          </div>

          {/* Queue Token Lifecycle Summary (6 KPIs) */}
          <div className="reports-stats-grid" style={{ marginBottom: 26 }}>
            <div className="stat-card">
              <div>
                <div className="stat-card-label">Total Tokens Generated</div>
                <div className="stat-card-value">
                  <AnimatedCounter value={summary.totalTokens ?? 0} />
                </div>
              </div>
              <div className="stat-card-icon">
                <Ticket size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Waiting Tokens</div>
                <div className="stat-card-value" style={{ color: '#fcd34d' }}>
                  <AnimatedCounter value={summary.waitingTokens ?? 0} />
                </div>
              </div>
              <div className="stat-card-icon">
                <Clock size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Called Tokens</div>
                <div className="stat-card-value" style={{ color: '#7dd3fc' }}>
                  <AnimatedCounter value={summary.calledTokens ?? 0} />
                </div>
              </div>
              <div className="stat-card-icon">
                <BellRing size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">In-Progress Tokens</div>
                <div className="stat-card-value" style={{ color: '#5eead4' }}>
                  <AnimatedCounter value={summary.inProgressTokens ?? 0} />
                </div>
              </div>
              <div className="stat-card-icon">
                <PlayCircle size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Completed Tokens</div>
                <div className="stat-card-value" style={{ color: '#86efac' }}>
                  <AnimatedCounter value={summary.completedTokens ?? 0} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                  {summary.completionRate ?? 0}% completion rate
                </div>
              </div>
              <div className="stat-card-icon">
                <CheckCircle2 size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-card-label">Skipped &amp; Cancelled</div>
                <div className="stat-card-value" style={{ color: '#fda4af' }}>
                  <AnimatedCounter value={summary.skippedAndCancelledTokens ?? 0} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                  {summary.skippedTokens ?? 0} skipped • {summary.cancelledTokens ?? 0} cancelled
                </div>
              </div>
              <div className="stat-card-icon">
                <SkipForward size={20} />
              </div>
            </div>
          </div>
        </>
      ) : null}

      <div className="service-cards" style={{ marginTop: 0 }}>
        <div className="service-card">
          <div className="service-card-icon">
            <Monitor size={22} />
          </div>
          <h3>Counter Management</h3>
          <p>Add, edit and delete service counters.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onManageCounters}
          >
            Manage Counters
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <Users size={22} />
          </div>
          <h3>Staff Management</h3>
          <p>Manage staff members and their assignments.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onManageStaff}
          >
            Manage Staff
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <Building2 size={22} />
          </div>
          <h3>Department Management</h3>
          <p>Manage government service departments.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onManageDepartments}
          >
            Manage Departments
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="service-card">
          <div className="service-card-icon">
            <BarChart3 size={22} />
          </div>
          <h3>Queue Reports</h3>
          <p>View daily, monthly, department, counter, and staff analytics.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onViewReports}
          >
            View Reports
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </PortalLayout>
  )
}

export default AdminDashboard
