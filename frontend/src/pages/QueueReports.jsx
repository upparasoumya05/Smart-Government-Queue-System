import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  BellRing,
  Building2,
  Calendar,
  CalendarRange,
  CheckCircle2,
  Clock,
  Download,
  FileBarChart2,
  Layers,
  LayoutDashboard,
  Loader2,
  Monitor,
  PlayCircle,
  Printer,
  RefreshCw,
  Search,
  Shield,
  SkipForward,
  Ticket,
  UserCheck,
  Users,
  X
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import StatusBadge from '../components/StatusBadge'
import { normalizeStatusLabel } from '../components/statusUtils'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/toastStore'
import { getAdminReports } from '../services/api'

const STATUS_COLORS = {
  Waiting: '#f59e0b',
  WAITING: '#f59e0b',
  Called: '#38bdf8',
  CALLED: '#38bdf8',
  'In Progress': '#2dd4bf',
  IN_PROGRESS: '#2dd4bf',
  Completed: '#22c55e',
  COMPLETED: '#22c55e',
  Skipped: '#fb7185',
  SKIPPED: '#fb7185',
  Cancelled: '#ef4444',
  CANCELLED: '#ef4444'
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0b1628',
  border: '1px solid rgba(45, 212, 191, 0.38)',
  borderRadius: '10px',
  color: '#f1f5f9',
  fontSize: '13px'
}

function toIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDateTime(isoString) {
  if (!isoString) return 'N/A'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'N/A'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function QueueReports({
  departments = [],
  counters = [],
  staffMembers = [],
  onBack,
  onManageCounters,
  onManageStaff,
  onManageDepartments,
  onLogout,
  onHome
}) {
  const { showToast } = useToast()

  // Backend filter states
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [datePreset, setDatePreset] = useState('all')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [activeSection, setActiveSection] = useState('all')

  // Report API state
  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Table search & sort
  const [searchQuery, setSearchQuery] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', dir: 'desc' })

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getAdminReports({
        departmentId: departmentFilter !== 'All' ? departmentFilter : null,
        startDate: startDate || null,
        endDate: endDate || null,
        status: statusFilter !== 'All' ? statusFilter : null
      })

      setReportData(data)
    } catch (err) {
      console.error('Admin reports load error:', err)
      setError(err.message || 'Unable to load reports from MySQL.')
    } finally {
      setLoading(false)
    }
  }, [departmentFilter, startDate, endDate, statusFilter])

  useEffect(() => {
    let cancelled = false

    const loadFilteredReports = async () => {
      try {
        const data = await getAdminReports({
          departmentId: departmentFilter !== 'All' ? departmentFilter : null,
          startDate: startDate || null,
          endDate: endDate || null,
          status: statusFilter !== 'All' ? statusFilter : null
        })
        if (!cancelled) {
          setReportData(data)
          setError('')
        }
      } catch (err) {
        console.error('Admin reports load error:', err)
        if (!cancelled) {
          setError(err.message || 'Unable to load reports from MySQL.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadFilteredReports()
    return () => {
      cancelled = true
    }
  }, [departmentFilter, startDate, endDate, statusFilter])

  const summary = useMemo(
    () =>
      reportData?.summary || {
        totalTokens: 0,
        waitingTokens: 0,
        calledTokens: 0,
        inProgressTokens: 0,
        completedTokens: 0,
        skippedTokens: 0,
        cancelledTokens: 0,
        skippedAndCancelledTokens: 0,
        completionRate: 0
      },
    [reportData]
  )

  const dailyReport = useMemo(() => reportData?.dailyReport || [], [reportData])
  const monthlyReport = useMemo(() => reportData?.monthlyReport || [], [reportData])
  const departmentStats = useMemo(() => reportData?.departmentStats || [], [reportData])
  const serviceStats = useMemo(() => reportData?.serviceStats || [], [reportData])
  const counterPerformance = useMemo(() => reportData?.counterPerformance || [], [reportData])
  const staffStats = useMemo(() => reportData?.staffStats || [], [reportData])
  const waitingVsCompletedByDept = useMemo(
    () => reportData?.waitingVsCompleted?.byDepartment || [],
    [reportData]
  )

  const recentTokens = useMemo(() => {
    const raw = reportData?.recentTokens || []
    return raw.map((t, index) => ({
      ...t,
      _index: index,
      number: t.tokenNumber || t.number || '—',
      citizenName: t.citizenName || 'Citizen Portal User',
      department: t.departmentName || '—',
      service: t.serviceName || '—',
      counterName: t.counterName || 'Unassigned',
      type: t.tokenType || 'Online',
      status: t.status || 'Waiting'
    }))
  }, [reportData])

  const statusChartData = useMemo(() => {
    const entries = [
      { name: 'Waiting', value: summary.waitingTokens || 0 },
      { name: 'Called', value: summary.calledTokens || 0 },
      { name: 'In Progress', value: summary.inProgressTokens || 0 },
      { name: 'Completed', value: summary.completedTokens || 0 },
      { name: 'Skipped', value: summary.skippedTokens || 0 },
      { name: 'Cancelled', value: summary.cancelledTokens || 0 }
    ]
    return entries.filter((e) => e.value > 0)
  }, [summary])

  const displayedTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const searched = q
      ? recentTokens.filter(
          (t) =>
            t.number.toLowerCase().includes(q) ||
            t.citizenName.toLowerCase().includes(q) ||
            t.department.toLowerCase().includes(q) ||
            t.service.toLowerCase().includes(q) ||
            t.counterName.toLowerCase().includes(q) ||
            t.type.toLowerCase().includes(q) ||
            t.status.toLowerCase().includes(q)
        )
      : recentTokens

    return [...searched].sort((a, b) => {
      const { key, dir } = sortConfig
      if (key === 'createdAt') {
        const valA = a.createdAt ? new Date(a.createdAt).getTime() : a._index
        const valB = b.createdAt ? new Date(b.createdAt).getTime() : b._index
        return dir === 'asc' ? valA - valB : valB - valA
      }
      const cmp = String(a[key] ?? '').localeCompare(String(b[key] ?? ''))
      return dir === 'asc' ? cmp : -cmp
    })
  }, [recentTokens, searchQuery, sortConfig])

  const hasActiveFilters =
    startDate !== '' ||
    endDate !== '' ||
    departmentFilter !== 'All' ||
    statusFilter !== 'All'

  function applyDatePreset(preset) {
    setDatePreset(preset)
    const today = new Date()
    if (preset === 'today') {
      const iso = toIsoDate(today)
      setStartDate(iso)
      setEndDate(iso)
    } else if (preset === '7days') {
      const past = new Date(today)
      past.setDate(today.getDate() - 6)
      setStartDate(toIsoDate(past))
      setEndDate(toIsoDate(today))
    } else if (preset === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
      setStartDate(toIsoDate(firstDay))
      setEndDate(toIsoDate(today))
    } else {
      setStartDate('')
      setEndDate('')
    }
  }

  function resetFilters() {
    setStartDate('')
    setEndDate('')
    setDatePreset('all')
    setDepartmentFilter('All')
    setStatusFilter('All')
    setSearchQuery('')
  }

  function handleSort(key) {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc'
    }))
  }

  function handleExportCsv() {
    if (displayedTokens.length === 0) {
      showToast({
        type: 'warning',
        title: 'Nothing to Export',
        message: 'No token records match the current report filters.'
      })
      return
    }

    const headers = [
      'Token Number',
      'Citizen Name',
      'Department',
      'Service',
      'Counter',
      'Token Type',
      'Status',
      'Generated Date/Time'
    ]

    const rows = displayedTokens.map((t) => [
      t.number,
      t.citizenName,
      t.department,
      t.service,
      t.counterName,
      t.type,
      t.status,
      formatDateTime(t.createdAt)
    ])

    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `smartqueue-report-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    showToast({
      type: 'success',
      title: 'CSV Exported',
      message: `Exported ${displayedTokens.length} token record(s) from MySQL.`
    })
  }

  function handlePrintReport() {
    window.print()
  }

  const departmentOptions = useMemo(() => {
    if (departments.length > 0) return departments
    return departmentStats.map((d) => ({ id: d.departmentId, name: d.departmentName }))
  }, [departments, departmentStats])

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: false, onClick: onBack },
    {
      label: 'Counter Management',
      icon: Monitor,
      active: false,
      badge: summary.totalCounters ?? (counters.length > 0 ? counters.length : null),
      onClick: onManageCounters
    },
    {
      label: 'Staff Management',
      icon: Users,
      active: false,
      badge: summary.totalStaff ?? (staffMembers.length > 0 ? staffMembers.length : null),
      onClick: onManageStaff
    },
    {
      label: 'Department Management',
      icon: Building2,
      active: false,
      badge: summary.totalDepartments ?? (departments.length > 0 ? departments.length : null),
      onClick: onManageDepartments
    },
    {
      label: 'Queue Reports',
      icon: BarChart3,
      active: true,
      badge: summary.totalTokens > 0 ? summary.totalTokens : null,
      onClick: () => {}
    }
  ]

  const showDailyMonthly = activeSection === 'all' || activeSection === 'periods'
  const showDeptService = activeSection === 'all' || activeSection === 'departments'
  const showCounterStaff = activeSection === 'all' || activeSection === 'counters'
  const showActivity = activeSection === 'all' || activeSection === 'activity'

  return (
    <PortalLayout
      brandTitle="SmartQueue Admin"
      roleLabel="Administrator"
      roleIcon={Shield}
      breadcrumb="Administration / Queue Reports"
      pageTitle="Queue Analytics & Reports"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Queue Analytics &amp; Reports</h1>
          <p>MySQL-aggregated daily, monthly, department, service, counter, and staff performance reports.</p>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={fetchReports}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Admin Dashboard
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handlePrintReport}
            disabled={loading || !reportData}
          >
            <Printer size={16} />
            Print Report
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExportCsv}
            disabled={displayedTokens.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="surface-panel no-print" style={{ marginBottom: 22 }}>
        <div className="filter-pills" style={{ marginBottom: 14 }}>
          {[
            { key: 'all', label: 'All Time' },
            { key: 'today', label: 'Today' },
            { key: '7days', label: 'Last 7 Days' },
            { key: 'month', label: 'This Month' }
          ].map((presetBtn) => {
            const isActive =
              presetBtn.key === 'all'
                ? !startDate && !endDate
                : datePreset === presetBtn.key
            return (
              <button
                key={presetBtn.key}
                type="button"
                aria-pressed={isActive}
                className={`filter-pill ${isActive ? 'active' : ''}`}
                onClick={() => applyDatePreset(presetBtn.key)}
              >
                {presetBtn.label}
              </button>
            )
          })}
        </div>

        <div className="reports-filter-bar">
          <div className="form-group">
            <label htmlFor="report-start-date">Start Date</label>
            <input
              id="report-start-date"
              type="date"
              className="form-control"
              value={startDate}
              onChange={(e) => {
                setDatePreset('custom')
                setStartDate(e.target.value)
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="report-end-date">End Date</label>
            <input
              id="report-end-date"
              type="date"
              className="form-control"
              value={endDate}
              onChange={(e) => {
                setDatePreset('custom')
                setEndDate(e.target.value)
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="report-dept-filter">Department</label>
            <select
              id="report-dept-filter"
              className="form-control"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              <option value="All">All Departments</option>
              {departmentOptions.map((dept) => (
                <option key={dept.id} value={String(dept.id)}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="report-status-filter">Token Status (Activity)</label>
            <select
              id="report-status-filter"
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Waiting">Waiting</option>
              <option value="Called">Called</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Skipped">Skipped</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ height: 42 }}
              onClick={resetFilters}
            >
              <X size={14} />
              Reset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert-banner alert-error" role="alert">
          <span className="alert-banner-content">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchReports}>
            Retry
          </button>
        </div>
      )}

      {loading && !reportData ? (
        <div className="loading-state-box" role="status" aria-live="polite" style={{ padding: 40 }}>
          <Loader2 size={22} className="spin-icon" aria-hidden="true" />
          <span>Calculating reports from MySQL...</span>
        </div>
      ) : (
        <>
          {/* Summary KPI Cards */}
          <div className="reports-stats-grid">
            <div className="stat-card">
              <div>
                <div className="stat-card-label">Total Tokens</div>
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
                <div className="stat-card-label">In Progress</div>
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

          {/* View Switcher Tabs */}
          <div className="filter-pills no-print" style={{ marginBottom: 20 }}>
            {[
              { key: 'all', label: 'All Reports' },
              { key: 'periods', label: 'Daily & Monthly' },
              { key: 'departments', label: 'Departments & Services' },
              { key: 'counters', label: 'Counters & Staff' },
              { key: 'activity', label: 'Recent Token Activity' }
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={activeSection === tab.key}
                className={`filter-pill ${activeSection === tab.key ? 'active' : ''}`}
                onClick={() => setActiveSection(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {summary.totalTokens === 0 && dailyReport.length === 0 ? (
            <div className="surface-panel" style={{ marginBottom: 24 }}>
              <EmptyState
                icon={FileBarChart2}
                title="No Tokens Found for Selected Filters"
                message="Try adjusting or resetting the date range or department filter."
                actionLabel={hasActiveFilters ? 'Reset Filters' : 'Back to Admin Dashboard'}
                onAction={hasActiveFilters ? resetFilters : onBack}
              />
            </div>
          ) : (
            <>
              {/* SECTION 1: DAILY & MONTHLY TOKEN REPORTS */}
              {showDailyMonthly && (
                <>
                  <div className="charts-grid">
                    {/* Daily Token Report Chart */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <Calendar size={17} style={{ color: 'var(--teal-400)' }} />
                          Daily Token Report
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={dailyReport} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                            <defs>
                              <linearGradient id="dailyReportGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5} />
                                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.04} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                            <Area
                              type="monotone"
                              dataKey="totalTokens"
                              name="Total Generated"
                              stroke="#22d3ee"
                              strokeWidth={2.5}
                              fill="url(#dailyReportGrad)"
                            />
                            <Area
                              type="monotone"
                              dataKey="completedTokens"
                              name="Completed"
                              stroke="#22c55e"
                              strokeWidth={2}
                              fill="transparent"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Monthly Token Report Chart */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <CalendarRange size={17} style={{ color: 'var(--teal-400)' }} />
                          Monthly Token Report
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={monthlyReport} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                            <Bar dataKey="totalTokens" name="Total" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="completedTokens" name="Completed" fill="#22c55e" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="waitingTokens" name="Waiting" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Daily & Monthly Breakdown Tables */}
                  <div className="charts-grid">
                    <div className="surface-panel" style={{ marginBottom: 0 }}>
                      <div className="panel-header">
                        <h2>
                          <Calendar size={17} style={{ color: 'var(--teal-400)' }} />
                          Daily Token Breakdown
                        </h2>
                        <span className="sidebar-badge">{dailyReport.length} day(s)</span>
                      </div>
                      <div className="table-responsive">
                        {dailyReport.length === 0 ? (
                          <EmptyState
                            icon={Calendar}
                            title="No Daily Data"
                            message="No daily token breakdown matches the selected filters."
                          />
                        ) : (
                          <table className="staff-table">
                            <thead>
                              <tr>
                                <th scope="col">Date</th>
                                <th scope="col">Total</th>
                                <th scope="col">Waiting</th>
                                <th scope="col">Called</th>
                                <th scope="col">In Progress</th>
                                <th scope="col">Completed</th>
                                <th scope="col">Skipped / Cancelled</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dailyReport.map((row) => (
                                <tr key={row.date}>
                                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{row.date}</td>
                                  <td><strong>{row.totalTokens}</strong></td>
                                  <td style={{ color: '#fcd34d' }}>{row.waitingTokens}</td>
                                  <td style={{ color: '#7dd3fc' }}>{row.calledTokens}</td>
                                  <td style={{ color: '#5eead4' }}>{row.inProgressTokens}</td>
                                  <td style={{ color: '#86efac' }}>{row.completedTokens}</td>
                                  <td style={{ color: '#fda4af' }}>{row.skippedAndCancelledTokens}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>

                    <div className="surface-panel" style={{ marginBottom: 0 }}>
                      <div className="panel-header">
                        <h2>
                          <CalendarRange size={17} style={{ color: 'var(--teal-400)' }} />
                          Monthly Token Breakdown
                        </h2>
                        <span className="sidebar-badge">{monthlyReport.length} month(s)</span>
                      </div>
                      <div className="table-responsive">
                        {monthlyReport.length === 0 ? (
                          <EmptyState
                            icon={CalendarRange}
                            title="No Monthly Data"
                            message="No monthly token breakdown matches the selected filters."
                          />
                        ) : (
                          <table className="staff-table">
                            <thead>
                              <tr>
                                <th scope="col">Month</th>
                                <th scope="col">Total</th>
                                <th scope="col">Waiting</th>
                                <th scope="col">Called</th>
                                <th scope="col">In Progress</th>
                                <th scope="col">Completed</th>
                                <th scope="col">Rate</th>
                              </tr>
                            </thead>
                            <tbody>
                              {monthlyReport.map((row) => (
                                <tr key={row.month}>
                                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{row.month}</td>
                                  <td><strong>{row.totalTokens}</strong></td>
                                  <td style={{ color: '#fcd34d' }}>{row.waitingTokens}</td>
                                  <td style={{ color: '#7dd3fc' }}>{row.calledTokens}</td>
                                  <td style={{ color: '#5eead4' }}>{row.inProgressTokens}</td>
                                  <td style={{ color: '#86efac' }}>{row.completedTokens}</td>
                                  <td>{row.completionRate}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* SECTION 2: DEPARTMENTS, SERVICES & WAITING VS COMPLETED */}
              {showDeptService && (
                <>
                  <div className="charts-grid" style={{ marginTop: showDailyMonthly ? 24 : 0 }}>
                    {/* Department-wise Token Statistics */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <Building2 size={17} style={{ color: 'var(--teal-400)' }} />
                          Department-wise Token Statistics
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={departmentStats} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="departmentName" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Bar dataKey="totalTokens" name="Total Tokens" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Waiting vs Completed Token Comparison */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <CheckCircle2 size={17} style={{ color: 'var(--teal-400)' }} />
                          Waiting vs Completed Comparison
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={waitingVsCompletedByDept} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="departmentName" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                            <Bar dataKey="waitingTokens" name="Waiting" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="completedTokens" name="Completed" fill="#22c55e" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Token Status Distribution Pie */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <BarChart3 size={17} style={{ color: 'var(--teal-400)' }} />
                          Overall Status Distribution
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={statusChartData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={52}
                              outerRadius={88}
                              paddingAngle={3}
                            >
                              {statusChartData.map((entry) => (
                                <Cell
                                  key={entry.name}
                                  fill={STATUS_COLORS[normalizeStatusLabel(entry.name)] || STATUS_COLORS[entry.name] || '#2dd4bf'}
                                />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Service-wise Token Statistics */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <Layers size={17} style={{ color: 'var(--teal-400)' }} />
                          Service-wise Token Statistics
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={serviceStats} margin={{ top: 10, right: 16, left: -12, bottom: 24 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis
                              dataKey="serviceName"
                              stroke="#94a3b8"
                              fontSize={11}
                              interval={0}
                              angle={-12}
                              textAnchor="end"
                              height={50}
                            />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Bar dataKey="totalTokens" name="Tokens" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Department & Service Tables */}
                  <div className="charts-grid">
                    <div className="surface-panel" style={{ marginBottom: 0 }}>
                      <div className="panel-header">
                        <h2>
                          <Building2 size={17} style={{ color: 'var(--teal-400)' }} />
                          Department-wise Breakdown
                        </h2>
                      </div>
                      <div className="table-responsive">
                        {departmentStats.length === 0 ? (
                          <EmptyState
                            icon={Building2}
                            title="No Department Statistics"
                            message="No department records match the selected filters."
                          />
                        ) : (
                          <table className="staff-table">
                            <thead>
                              <tr>
                                <th scope="col">Department</th>
                                <th scope="col">Total</th>
                                <th scope="col">Waiting</th>
                                <th scope="col">Called / Active</th>
                                <th scope="col">Completed</th>
                                <th scope="col">Skipped / Cancelled</th>
                                <th scope="col">Completion</th>
                              </tr>
                            </thead>
                            <tbody>
                              {departmentStats.map((d) => (
                                <tr key={d.departmentId}>
                                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{d.departmentName}</td>
                                  <td><strong>{d.totalTokens}</strong></td>
                                  <td style={{ color: '#fcd34d' }}>{d.waitingTokens}</td>
                                  <td style={{ color: '#5eead4' }}>{(d.calledTokens || 0) + (d.inProgressTokens || 0)}</td>
                                  <td style={{ color: '#86efac' }}>{d.completedTokens}</td>
                                  <td style={{ color: '#fda4af' }}>{d.skippedAndCancelledTokens}</td>
                                  <td>{d.completionRate}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>

                    <div className="surface-panel" style={{ marginBottom: 0 }}>
                      <div className="panel-header">
                        <h2>
                          <Layers size={17} style={{ color: 'var(--teal-400)' }} />
                          Service-wise Breakdown
                        </h2>
                      </div>
                      <div className="table-responsive">
                        {serviceStats.length === 0 ? (
                          <EmptyState
                            icon={Layers}
                            title="No Service Statistics"
                            message="No service records match the selected filters."
                          />
                        ) : (
                          <table className="staff-table">
                            <thead>
                              <tr>
                                <th scope="col">Service</th>
                                <th scope="col">Department</th>
                                <th scope="col">Total</th>
                                <th scope="col">Waiting</th>
                                <th scope="col">Completed</th>
                                <th scope="col">Skipped / Cancelled</th>
                              </tr>
                            </thead>
                            <tbody>
                              {serviceStats.map((s) => (
                                <tr key={s.serviceId}>
                                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.serviceName}</td>
                                  <td>{s.departmentName}</td>
                                  <td><strong>{s.totalTokens}</strong></td>
                                  <td style={{ color: '#fcd34d' }}>{s.waitingTokens}</td>
                                  <td style={{ color: '#86efac' }}>{s.completedTokens}</td>
                                  <td style={{ color: '#fda4af' }}>{s.skippedAndCancelledTokens}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* SECTION 3: COUNTER PERFORMANCE & STAFF COMPLETED STATS */}
              {showCounterStaff && (
                <>
                  <div className="charts-grid" style={{ marginTop: showDailyMonthly || showDeptService ? 24 : 0 }}>
                    {/* Counter-wise Performance Chart */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <Monitor size={17} style={{ color: 'var(--teal-400)' }} />
                          Counter-wise Performance
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={counterPerformance} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="counterName" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                            <Bar dataKey="totalHandled" name="Total Handled" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="completedTokens" name="Completed" fill="#22c55e" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="skippedTokens" name="Skipped" fill="#fb7185" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Staff-wise Completed Service Chart */}
                    <div className="chart-card">
                      <div className="chart-card-header">
                        <h3>
                          <UserCheck size={17} style={{ color: 'var(--teal-400)' }} />
                          Staff-wise Completed Services
                        </h3>
                      </div>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={staffStats} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis
                              dataKey="fullName"
                              stroke="#94a3b8"
                              fontSize={11.5}
                              interval={0}
                              angle={-10}
                              textAnchor="end"
                              height={48}
                            />
                            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                            <Bar dataKey="completedServices" name="Completed Services" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="skippedTokens" name="Skipped at Counter" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="charts-grid">
                    {/* Counter-wise Performance Table */}
                    <div className="surface-panel" style={{ marginBottom: 0 }}>
                      <div className="panel-header">
                        <h2>
                          <Monitor size={17} style={{ color: 'var(--teal-400)' }} />
                          Counter-wise Performance Details
                        </h2>
                      </div>
                      {counterPerformance.length === 0 ? (
                        <EmptyState
                          icon={Monitor}
                          title="No Counters Found"
                          message="No counters match the current department filter."
                        />
                      ) : (
                        <div className="table-responsive">
                          <table className="staff-table">
                            <thead>
                              <tr>
                                <th scope="col">Counter</th>
                                <th scope="col">Department</th>
                                <th scope="col">Handled</th>
                                <th scope="col">Called</th>
                                <th scope="col">In Progress</th>
                                <th scope="col">Completed</th>
                                <th scope="col">Skipped</th>
                                <th scope="col">Rate</th>
                              </tr>
                            </thead>
                            <tbody>
                              {counterPerformance.map((c) => (
                                <tr key={c.counterId}>
                                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {c.counterName}
                                    {c.counterNumber ? ` (${c.counterNumber})` : ''}
                                  </td>
                                  <td>{c.departmentName}</td>
                                  <td><strong>{c.totalHandled}</strong></td>
                                  <td style={{ color: '#7dd3fc' }}>{c.calledTokens}</td>
                                  <td style={{ color: '#5eead4' }}>{c.inProgressTokens}</td>
                                  <td style={{ color: '#86efac' }}>{c.completedTokens}</td>
                                  <td style={{ color: '#fda4af' }}>{c.skippedTokens}</td>
                                  <td>{c.completionRate}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Staff-wise Completed Service Table */}
                    <div className="surface-panel" style={{ marginBottom: 0 }}>
                      <div className="panel-header">
                        <h2>
                          <Users size={17} style={{ color: 'var(--teal-400)' }} />
                          Staff-wise Completed Services
                        </h2>
                      </div>
                      {staffStats.length === 0 ? (
                        <EmptyState
                          icon={Users}
                          title="No Staff Found"
                          message="No staff members match the current department filter."
                        />
                      ) : (
                        <div className="table-responsive">
                          <table className="staff-table">
                            <thead>
                              <tr>
                                <th scope="col">Emp ID</th>
                                <th scope="col">Staff Name</th>
                                <th scope="col">Role</th>
                                <th scope="col">Assigned Counter</th>
                                <th scope="col">Completed</th>
                                <th scope="col">Skipped</th>
                                <th scope="col">Total Counter Tokens</th>
                              </tr>
                            </thead>
                            <tbody>
                              {staffStats.map((s) => (
                                <tr key={s.staffId}>
                                  <td>
                                    <span className="emp-id-badge">{s.employeeId}</span>
                                  </td>
                                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.fullName}</td>
                                  <td>
                                    <span className="role-pill">{s.role}</span>
                                  </td>
                                  <td>{s.counterName}</td>
                                  <td style={{ color: '#86efac', fontWeight: 700 }}>{s.completedServices}</td>
                                  <td style={{ color: '#fda4af' }}>{s.skippedTokens}</td>
                                  <td>{s.totalCounterTokens}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* SECTION 4: RECENT TOKEN ACTIVITY */}
              {showActivity && (
                <div
                  className="surface-panel"
                  style={{ marginTop: showDailyMonthly || showDeptService || showCounterStaff ? 24 : 0 }}
                >
                  <div className="panel-header">
                    <h2>
                      <Ticket size={18} style={{ color: 'var(--teal-400)' }} />
                      Recent Token Activity
                    </h2>
                    <div className="no-print search-bar-row">
                      <div className="input-wrapper search-input-flex">
                        <span className="input-icon">
                          <Search size={15} />
                        </span>
                        <input
                          aria-label="Search token activity"
                          type="text"
                          className="form-control with-icon"
                          placeholder="Search token, citizen, service..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                      <span className="sidebar-badge">{displayedTokens.length} records</span>
                    </div>
                  </div>

                  {displayedTokens.length === 0 ? (
                    <EmptyState
                      icon={Search}
                      title="No Matching Activity"
                      message="No MySQL token records matched your current filters or search query."
                      actionLabel={searchQuery ? 'Clear Search' : undefined}
                      onAction={searchQuery ? () => setSearchQuery('') : undefined}
                    />
                  ) : (
                    <div className="table-responsive">
                      <table className="staff-table">
                        <thead>
                          <tr>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('number')}>
                                Token Number <ArrowUpDown size={12} />
                              </button>
                            </th>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('citizenName')}>
                                Citizen Name <ArrowUpDown size={12} />
                              </button>
                            </th>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('department')}>
                                Department <ArrowUpDown size={12} />
                              </button>
                            </th>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('service')}>
                                Service <ArrowUpDown size={12} />
                              </button>
                            </th>
                            <th scope="col">Counter</th>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('type')}>
                                Token Type <ArrowUpDown size={12} />
                              </button>
                            </th>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('status')}>
                                Status <ArrowUpDown size={12} />
                              </button>
                            </th>
                            <th scope="col">
                              <button type="button" className="sort-header-btn" onClick={() => handleSort('createdAt')}>
                                Generated Date/Time <ArrowUpDown size={12} />
                              </button>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {displayedTokens.map((token, idx) => (
                            <tr key={`${token.number}-${idx}`}>
                              <td>
                                <span className="emp-id-badge">{token.number}</span>
                              </td>
                              <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                {token.citizenName}
                              </td>
                              <td>{token.department}</td>
                              <td>{token.service}</td>
                              <td>{token.counterName}</td>
                              <td>
                                <span className="role-pill">{token.type}</span>
                              </td>
                              <td>
                                <StatusBadge status={token.status} />
                              </td>
                              <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                                {formatDateTime(token.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </PortalLayout>
  )
}

export default QueueReports
