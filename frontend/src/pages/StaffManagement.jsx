import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Building2,
  Edit3,
  Eye,
  LayoutDashboard,
  Loader2,
  Mail,
  Monitor,
  Phone,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
  X
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/toastStore'

const ROLES = ['Receptionist', 'Staff']
const DEFAULT_DEPT_NAMES = ['MeeSeva', 'Aadhaar Services', 'Civil Supplies']
const ACCOUNT_STATUSES = ['Active', 'Inactive']

function generateEmployeeId(existingStaff) {
  const usedIds = new Set(
    existingStaff.map((member) => member.employeeId.toUpperCase())
  )
  let seq = existingStaff.length + 1001
  while (usedIds.has(`EMP-${seq}`)) {
    seq += 1
  }
  return `EMP-${seq}`
}

function StaffManagement({
  staffMembers = [],
  counters = [],
  departments = [],
  onSaveStaff,
  onDeleteStaff,
  onToggleStaffStatus,
  onAssignCounter,
  onRemoveCounterAssignment,
  onBack,
  onManageCounters,
  onManageDepartments,
  onViewReports,
  onLogout,
  onHome
}) {
  const { showToast } = useToast()

  const departmentNames = useMemo(() => {
    const activeNames = departments
      .filter((d) => d.status === 'Active')
      .map((d) => d.name)
    const allNames = new Set([
      ...(activeNames.length > 0 ? activeNames : DEFAULT_DEPT_NAMES),
      ...staffMembers.map((s) => s.department).filter(Boolean)
    ])
    return Array.from(allNames)
  }, [departments, staffMembers])

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')

  // Add / Edit modal state
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingStaffId, setEditingStaffId] = useState(null)
  const [formData, setFormData] = useState({
    employeeId: '',
    fullName: '',
    email: '',
    mobile: '',
    role: 'Staff',
    department: 'MeeSeva',
    assignedCounter: '',
    status: 'Active',
    password: ''
  })
  const [formErrors, setFormErrors] = useState({})

  // View Details modal state
  const [viewingStaffId, setViewingStaffId] = useState(null)

  // Quick Counter Assignment modal state
  const [assignModalStaffId, setAssignModalStaffId] = useState(null)
  const [selectedCounterForAssign, setSelectedCounterForAssign] = useState('')

  // Delete & assignment confirmation dialog states
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [removeAssignTarget, setRemoveAssignTarget] = useState(null)
  const [savingStaff, setSavingStaff] = useState(false)

  useEffect(() => {
    if (!formModalOpen && viewingStaffId === null && assignModalStaffId === null) return
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (assignModalStaffId !== null) setAssignModalStaffId(null)
      else if (viewingStaffId !== null) setViewingStaffId(null)
      else if (formModalOpen) {
        setFormModalOpen(false)
        setEditingStaffId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [formModalOpen, viewingStaffId, assignModalStaffId])

  const viewingStaff = useMemo(
    () => staffMembers.find((item) => item.id === viewingStaffId) || null,
    [staffMembers, viewingStaffId]
  )

  const assignModalStaff = useMemo(
    () => staffMembers.find((item) => item.id === assignModalStaffId) || null,
    [staffMembers, assignModalStaffId]
  )

  // Summary counts
  const totalCount = staffMembers.length
  const activeCount = staffMembers.filter((s) => s.status === 'Active').length
  const assignedCount = staffMembers.filter((s) => Boolean(s.assignedCounter)).length
  const unassignedCount = staffMembers.filter((s) => !s.assignedCounter).length

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return staffMembers.filter((member) => {
      const matchesQuery =
        !query ||
        member.fullName.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.employeeId.toLowerCase().includes(query)
      const matchesRole = roleFilter === 'All' || member.role === roleFilter
      const matchesDepartment =
        departmentFilter === 'All' || member.department === departmentFilter
      return matchesQuery && matchesRole && matchesDepartment
    })
  }, [staffMembers, searchQuery, roleFilter, departmentFilter])

  const hasActiveFilters =
    searchQuery.trim() !== '' || roleFilter !== 'All' || departmentFilter !== 'All'

  function openAddModal() {
    setEditingStaffId(null)
    setFormErrors({})
    setFormData({
      employeeId: generateEmployeeId(staffMembers),
      fullName: '',
      email: '',
      mobile: '',
      role: 'Staff',
      department: departmentNames[0] || 'MeeSeva',
      assignedCounter: '',
      status: 'Active',
      password: ''
    })
    setFormModalOpen(true)
  }

  function openEditModal(member) {
    const counterStillExists =
      member.assignedCounter &&
      counters.some((c) => c.name === member.assignedCounter)

    setEditingStaffId(member.id)
    setFormErrors({})
    setFormData({
      employeeId: member.employeeId,
      fullName: member.fullName,
      email: member.email,
      mobile: member.mobile,
      role: member.role,
      department: member.department,
      assignedCounter: counterStillExists ? member.assignedCounter : '',
      status: member.status,
      password: ''
    })
    setFormModalOpen(true)
  }

  function openAssignModal(member) {
    const counterStillExists =
      member.assignedCounter &&
      counters.some((c) => c.name === member.assignedCounter)

    setAssignModalStaffId(member.id)
    setSelectedCounterForAssign(counterStillExists ? member.assignedCounter : '')
  }

  function validateForm() {
    const errors = {}
    const trimmedId = formData.employeeId.trim()
    const trimmedName = formData.fullName.trim()
    const trimmedEmail = formData.email.trim()
    const trimmedMobile = formData.mobile.trim()

    if (!trimmedId) {
      errors.employeeId = 'Employee ID is required.'
    } else {
      const duplicateId = staffMembers.some(
        (member) =>
          member.id !== editingStaffId &&
          member.employeeId.trim().toLowerCase() === trimmedId.toLowerCase()
      )
      if (duplicateId) {
        errors.employeeId = 'This Employee ID already exists.'
      }
    }

    if (!trimmedName) {
      errors.fullName = 'Full name is required.'
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.'
    } else {
      const duplicateEmail = staffMembers.some(
        (member) =>
          member.id !== editingStaffId &&
          member.email.trim().toLowerCase() === trimmedEmail.toLowerCase()
      )
      if (duplicateEmail) {
        errors.email = 'This email address is already registered.'
      }
    }

    if (!trimmedMobile) {
      errors.mobile = 'Mobile number is required.'
    } else if (!/^[6-9]\d{9}$/.test(trimmedMobile)) {
      errors.mobile = 'Enter a valid 10-digit Indian mobile number (starts with 6-9).'
    }

    if (!ROLES.includes(formData.role)) {
      errors.role = 'Select a valid role.'
    }

    if (!departmentNames.includes(formData.department)) {
      errors.department = 'Select a valid department.'
    }

    if (
      formData.assignedCounter &&
      !counters.some((c) => c.name === formData.assignedCounter)
    ) {
      errors.assignedCounter = 'Selected counter no longer exists.'
    }

    if (!ACCOUNT_STATUSES.includes(formData.status)) {
      errors.status = 'Select a valid account status.'
    }

    if (formData.password && formData.password.trim().length > 0 && formData.password.trim().length < 6) {
      errors.password = 'Password must be at least 6 characters.'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  function handleFormSubmit(event) {
    event.preventDefault()

    if (!validateForm()) {
      showToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fix the highlighted fields before saving.'
      })
      return
    }

    const payload = {
      id: editingStaffId || Date.now(),
      employeeId: formData.employeeId.trim(),
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      mobile: formData.mobile.trim(),
      role: formData.role,
      department: formData.department,
      assignedCounter: formData.assignedCounter,
      status: formData.status,
      password: formData.password.trim()
    }

    setSavingStaff(true)
    onSaveStaff(payload, editingStaffId !== null)
      .then(() => {
        setFormModalOpen(false)
        setEditingStaffId(null)
      })
      .catch(() => {
        // Error toast shown cleanly in App.jsx; keep modal open
      })
      .finally(() => {
        setSavingStaff(false)
      })
  }

  async function handleQuickAssignSubmit(event) {
    event.preventDefault()
    if (!assignModalStaff) return

    if (!selectedCounterForAssign) {
      showToast({
        type: 'error',
        title: 'Select Counter',
        message: 'Please select an existing counter or choose Remove Assignment.'
      })
      return
    }

    const exists = counters.some((c) => c.name === selectedCounterForAssign)
    if (!exists) {
      showToast({
        type: 'error',
        title: 'Counter Unavailable',
        message: 'Selected counter no longer exists.'
      })
      return
    }

    try {
      await onAssignCounter(assignModalStaff.id, selectedCounterForAssign)
      showToast({
        type: 'success',
        title: 'Counter Assigned',
        message: `${assignModalStaff.fullName} assigned to ${selectedCounterForAssign}.`
      })
      setAssignModalStaffId(null)
    } catch {
      // App.jsx handles assignment error toast
    }
  }

  function handleRemoveAssignment(member) {
    setRemoveAssignTarget(member)
  }

  async function handleConfirmRemoveAssignment() {
    if (!removeAssignTarget) return
    const member = removeAssignTarget
    try {
      await onRemoveCounterAssignment(member.id)
      showToast({
        type: 'warning',
        title: 'Assignment Removed',
        message: `Counter assignment removed for ${member.fullName}.`
      })
      setAssignModalStaffId(null)
      setRemoveAssignTarget(null)
    } catch {
      // App.jsx displays error toast cleanly
    }
  }

  async function handleToggleStatus(member) {
    const nextStatus = member.status === 'Active' ? 'Inactive' : 'Active'
    try {
      await onToggleStaffStatus(member.id)
      showToast({
        type: nextStatus === 'Active' ? 'success' : 'warning',
        title: `Staff ${nextStatus}`,
        message: `${member.fullName} is now ${nextStatus}.`
      })
    } catch {
      // App.jsx displays status error toast
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    try {
      await onDeleteStaff(deleteTarget.id)
      if (viewingStaffId === deleteTarget.id) {
        setViewingStaffId(null)
      }
      setDeleteTarget(null)
    } catch {
      // App.jsx handles delete error toast
    }
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, active: false, onClick: onBack },
    {
      label: 'Counter Management',
      icon: Monitor,
      active: false,
      badge: counters.length > 0 ? counters.length : null,
      onClick: onManageCounters
    },
    {
      label: 'Staff Management',
      icon: Users,
      active: true,
      badge: staffMembers.length > 0 ? staffMembers.length : null,
      onClick: () => {}
    },
    ...(onManageDepartments
      ? [
          {
            label: 'Department Management',
            icon: Building2,
            active: false,
            badge: departments.length > 0 ? departments.length : null,
            onClick: onManageDepartments
          }
        ]
      : []),
    ...(onViewReports
      ? [
          {
            label: 'Queue Reports',
            icon: BarChart3,
            active: false,
            onClick: onViewReports
          }
        ]
      : [])
  ]

  return (
    <PortalLayout
      brandTitle="SmartQueue Admin"
      roleLabel="Administrator"
      roleIcon={Shield}
      breadcrumb="Administration / Staff Management"
      pageTitle="Staff Management"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Staff Management</h1>
          <p>Manage receptionists, counter staff, roles, account status, and counter assignments.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Admin Dashboard
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <UserPlus size={17} />
            Add New Staff
          </button>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Total Staff</div>
            <div className="stat-card-value">
              <AnimatedCounter value={totalCount} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Users size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Active Staff</div>
            <div className="stat-card-value">
              <AnimatedCounter value={activeCount} />
            </div>
          </div>
          <div className="stat-card-icon">
            <UserCheck size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Assigned Staff</div>
            <div className="stat-card-value">
              <AnimatedCounter value={assignedCount} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Monitor size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Unassigned Staff</div>
            <div className="stat-card-value">
              <AnimatedCounter value={unassignedCount} />
            </div>
          </div>
          <div className="stat-card-icon">
            <UserX size={21} />
          </div>
        </div>
      </div>

      {/* Directory Panel */}
      <div className="surface-panel">
        <div className="staff-toolbar">
          <div className="input-wrapper">
            <span className="input-icon">
              <Search size={16} />
            </span>
            <input
              aria-label="Search staff"
              className="form-control with-icon"
              type="text"
              placeholder="Search by name, email or employee ID..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <select
            aria-label="Filter by role"
            className="form-control"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="All">All Roles</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by department"
            className="form-control"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All">All Departments</option>
            {departmentNames.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {hasActiveFilters ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearchQuery('')
                setRoleFilter('All')
                setDepartmentFilter('All')
              }}
            >
              <X size={14} />
              Reset
            </button>
          ) : (
            <span style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              {filteredStaff.length} {filteredStaff.length === 1 ? 'member' : 'members'}
            </span>
          )}
        </div>

        {staffMembers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Staff Members Yet"
            message="Add your first receptionist or counter staff member to begin assigning service counters."
            actionLabel="Add New Staff"
            onAction={openAddModal}
          />
        ) : filteredStaff.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No Matching Staff"
            message="No staff members match your current search or filter criteria."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery('')
              setRoleFilter('All')
              setDepartmentFilter('All')
            }}
          />
        ) : (
          <div className="table-responsive">
            <table className="staff-table">
              <thead>
                <tr>
                  <th scope="col">Employee ID</th>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">Role</th>
                  <th scope="col">Department</th>
                  <th scope="col">Assigned Counter</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <span className="emp-id-badge">{member.employeeId}</span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      {member.fullName}
                    </td>
                    <td className="staff-email-cell" title={member.email}>
                      {member.email}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                      {member.mobile}
                    </td>
                    <td>
                      <span className="role-pill">{member.role}</span>
                    </td>
                    <td>{member.department}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openAssignModal(member)}
                        title="Assign or change counter"
                        aria-label={`Assign or change counter for ${member.fullName}`}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer'
                        }}
                      >
                        {member.assignedCounter ? (
                          <span className="counter-chip">
                            <Monitor size={13} />
                            {member.assignedCounter}
                          </span>
                        ) : (
                          <span className="counter-chip-unassigned">
                            Unassigned
                          </span>
                        )}
                      </button>
                    </td>
                    <td>
                      <StatusBadge status={member.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="icon-action-btn"
                          title="View Details"
                          aria-label={`View Details for ${member.fullName}`}
                          onClick={() => setViewingStaffId(member.id)}
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          type="button"
                          className="icon-action-btn"
                          title="Edit"
                          aria-label={`Edit ${member.fullName}`}
                          onClick={() => openEditModal(member)}
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          className="icon-action-btn warning"
                          title={member.status === 'Active' ? 'Deactivate' : 'Activate'}
                          aria-label={`${member.status === 'Active' ? 'Deactivate' : 'Activate'} ${member.fullName}`}
                          onClick={() => handleToggleStatus(member)}
                        >
                          {member.status === 'Active' ? (
                            <PowerOff size={15} />
                          ) : (
                            <Power size={15} />
                          )}
                        </button>

                        <button
                          type="button"
                          className="icon-action-btn danger"
                          title="Delete"
                          aria-label={`Delete ${member.fullName}`}
                          onClick={() => setDeleteTarget(member)}
                        >
                          <Trash2 size={15} />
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

      {/* Add / Edit Staff Modal */}
      {formModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-form-modal-title"
        >
          <div className="modal-dialog-lg">
            <div className="modal-title-bar">
              <h2 id="staff-form-modal-title">
                {editingStaffId !== null ? (
                  <>
                    <Edit3 size={19} style={{ color: 'var(--teal-400)' }} />
                    Edit Staff Member
                  </>
                ) : (
                  <>
                    <UserPlus size={19} style={{ color: 'var(--teal-400)' }} />
                    Add New Staff
                  </>
                )}
              </h2>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Close staff form"
                onClick={() => setFormModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleFormSubmit} noValidate>
              <div className="modal-grid-2">
                <div className="form-group">
                  <label htmlFor="staff-emp-id">Employee ID</label>
                  <div className="input-wrapper">
                    <input
                      id="staff-emp-id"
                      className="form-control with-action"
                      type="text"
                      value={formData.employeeId}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, employeeId: e.target.value }))
                      }
                      placeholder="EMP-1001"
                      required
                    />
                    {editingStaffId === null && (
                      <button
                        type="button"
                        className="input-action-btn"
                        title="Regenerate Employee ID"
                        aria-label="Regenerate Employee ID"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            employeeId: generateEmployeeId(staffMembers)
                          }))
                        }
                      >
                        <RefreshCw size={14} />
                      </button>
                    )}
                  </div>
                  {formErrors.employeeId && (
                    <span className="field-error">{formErrors.employeeId}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="staff-full-name">Full Name</label>
                  <input
                    id="staff-full-name"
                    className="form-control"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    placeholder="Enter full name"
                    required
                  />
                  {formErrors.fullName && (
                    <span className="field-error">{formErrors.fullName}</span>
                  )}
                </div>
              </div>

              <div className="modal-grid-2">
                <div className="form-group">
                  <label htmlFor="staff-email">Email</label>
                  <input
                    id="staff-email"
                    className="form-control"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="staff@smartqueue.gov.in"
                    required
                  />
                  {formErrors.email && (
                    <span className="field-error">{formErrors.email}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="staff-mobile">Mobile Number</label>
                  <input
                    id="staff-mobile"
                    className="form-control"
                    type="tel"
                    maxLength="10"
                    value={formData.mobile}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, mobile: e.target.value }))
                    }
                    placeholder="10-digit Indian mobile"
                    required
                  />
                  {formErrors.mobile && (
                    <span className="field-error">{formErrors.mobile}</span>
                  )}
                </div>
              </div>

              <div className="modal-grid-2">
                <div className="form-group">
                  <label htmlFor="staff-role">Role</label>
                  <select
                    id="staff-role"
                    className="form-control"
                    value={formData.role}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, role: e.target.value }))
                    }
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  {formErrors.role && (
                    <span className="field-error">{formErrors.role}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="staff-department">Department</label>
                  <select
                    id="staff-department"
                    className="form-control"
                    value={formData.department}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, department: e.target.value }))
                    }
                  >
                    {departmentNames.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  {formErrors.department && (
                    <span className="field-error">{formErrors.department}</span>
                  )}
                </div>
              </div>

              <div className="modal-grid-2">
                <div className="form-group">
                  <label htmlFor="staff-assign-counter">Assign Counter</label>
                  <select
                    id="staff-assign-counter"
                    className="form-control"
                    value={formData.assignedCounter}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        assignedCounter: e.target.value
                      }))
                    }
                  >
                    <option value="">Unassigned</option>
                    {counters.map((counter) => (
                      <option key={counter.id} value={counter.name}>
                        {counter.name} ({counter.department})
                      </option>
                    ))}
                  </select>
                  {formErrors.assignedCounter && (
                    <span className="field-error">{formErrors.assignedCounter}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="staff-status">Account Status</label>
                  <select
                    id="staff-status"
                    className="form-control"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                  >
                    {ACCOUNT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {formErrors.status && (
                    <span className="field-error">{formErrors.status}</span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="staff-portal-password">
                  {editingStaffId !== null
                    ? 'Reset Portal Password (optional)'
                    : 'Portal Login Password (optional, min 6 chars)'}
                </label>
                <input
                  id="staff-portal-password"
                  className="form-control"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder={
                    editingStaffId !== null
                      ? 'Leave blank to keep existing login password'
                      : 'Leave blank to allow first-time activation via Employee ID'
                  }
                />
                {formErrors.password && (
                  <span className="field-error">{formErrors.password}</span>
                )}
              </div>

              <div className="modal-actions" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setFormModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingStaff}>
                  {savingStaff ? (
                    <>
                      <Loader2 size={16} className="spin-icon" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <BadgeCheck size={16} />
                      {editingStaffId !== null ? 'Update Staff' : 'Save Staff'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Staff Details Modal */}
      {viewingStaff && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-details-title"
        >
          <div className="modal-dialog-lg">
            <div className="modal-title-bar">
              <h2 id="staff-details-title">
                <Users size={19} style={{ color: 'var(--teal-400)' }} />
                Staff Profile Details
              </h2>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Close details"
                onClick={() => setViewingStaffId(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{viewingStaff.fullName}</div>
                <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="emp-id-badge">{viewingStaff.employeeId}</span>
                  <span className="role-pill">{viewingStaff.role}</span>
                </div>
              </div>
              <StatusBadge status={viewingStaff.status} />
            </div>

            <div className="detail-grid">
              <div className="detail-box">
                <span><Mail size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />Email</span>
                <strong>{viewingStaff.email}</strong>
              </div>
              <div className="detail-box">
                <span><Phone size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />Mobile Number</span>
                <strong>{viewingStaff.mobile}</strong>
              </div>
              <div className="detail-box">
                <span>Department</span>
                <strong>{viewingStaff.department}</strong>
              </div>
              <div className="detail-box">
                <span>Assigned Counter</span>
                <strong>{viewingStaff.assignedCounter || 'Unassigned'}</strong>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const target = viewingStaff
                  setViewingStaffId(null)
                  openAssignModal(target)
                }}
              >
                <Monitor size={15} />
                {viewingStaff.assignedCounter ? 'Change Counter' : 'Assign Counter'}
              </button>

              {viewingStaff.assignedCounter && (
                <button
                  type="button"
                  className="btn btn-warning btn-sm"
                  onClick={() => handleRemoveAssignment(viewingStaff)}
                >
                  <UserMinus size={15} />
                  Remove Assignment
                </button>
              )}

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const target = viewingStaff
                  setViewingStaffId(null)
                  openEditModal(target)
                }}
              >
                <Edit3 size={15} />
                Edit Staff
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Assign / Change Counter Modal */}
      {assignModalStaff && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-assign-title"
        >
          <div className="modal-dialog" style={{ borderColor: 'var(--border-teal)' }}>
            <div className="modal-title-bar">
              <h2 id="quick-assign-title">
                <Monitor size={18} style={{ color: 'var(--teal-400)' }} />
                Counter Assignment
              </h2>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Close assignment modal"
                onClick={() => setAssignModalStaffId(null)}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>
              Assign or change the service counter for <strong style={{ color: 'var(--text-primary)' }}>{assignModalStaff.fullName}</strong> ({assignModalStaff.employeeId}).
            </p>

            <form className="form-stack" onSubmit={handleQuickAssignSubmit}>
              <div className="form-group">
                <label htmlFor="quick-counter-select">Select Counter</label>
                <select
                  id="quick-counter-select"
                  className="form-control"
                  value={selectedCounterForAssign}
                  onChange={(e) => setSelectedCounterForAssign(e.target.value)}
                >
                  <option value="">Choose Counter</option>
                  {counters.map((counter) => (
                    <option key={counter.id} value={counter.name}>
                      {counter.name} ({counter.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions" style={{ marginTop: 6 }}>
                {assignModalStaff.assignedCounter && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemoveAssignment(assignModalStaff)}
                  >
                    <UserMinus size={14} />
                    Remove Assignment
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAssignModalStaffId(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Staff Member?"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.fullName} (${deleteTarget.employeeId})? Any linked counter assignment will also be removed.`
            : ''
        }
        confirmLabel="Delete Staff"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Remove Assignment Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(removeAssignTarget)}
        title="Remove Counter Assignment?"
        variant="warning"
        message={
          removeAssignTarget
            ? `Remove ${removeAssignTarget.fullName} (${removeAssignTarget.employeeId}) from counter "${removeAssignTarget.assignedCounter}"? They will no longer serve queue tokens until reassigned.`
            : ''
        }
        confirmLabel="Remove Assignment"
        onCancel={() => setRemoveAssignTarget(null)}
        onConfirm={handleConfirmRemoveAssignment}
      />
    </PortalLayout>
  )
}

export default StaffManagement
