
import { useState } from 'react'
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Edit3,
  LayoutDashboard,
  Loader2,
  Monitor,
  PlusCircle,
  Shield,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X
} from 'lucide-react'

import PortalLayout from '../components/PortalLayout'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import AnimatedCounter from '../components/AnimatedCounter'
import { useToast } from '../components/toastStore'

function CounterManagement({
  counters = [],
  departments = [],
  staffMembers = [],
  staffAssignments = [],
  staffCount = 0,

  onSaveCounter,
  onDeleteCounter,
  onAssignStaffToCounter,
  onRemoveStaffAssignment,

  onManageStaff,
  onManageDepartments,
  onViewReports,
  onBack,
  onLogout,
  onHome
}) {
  const { showToast } = useToast()

  const [counterNumber, setCounterNumber] = useState('')
  const [counterName, setCounterName] = useState('')
  const [department, setDepartment] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('Active')
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [assignedCounter, setAssignedCounter] = useState('')
  const [assigning, setAssigning] = useState(false)

  const selectedStaffMember = staffMembers.find(
    (s) => String(s.id) === String(selectedStaffId)
  )
  const eligibleCountersForStaff = selectedStaffMember
    ? counters.filter(
        (c) =>
          String(c.departmentId) === String(selectedStaffMember.departmentId) &&
          (c.status || 'Active') === 'Active'
      )
    : counters

  const [confirmState, setConfirmState] = useState({
    open: false,
    type: null,
    target: null
  })

  function resetCounterForm() {
    setCounterNumber('')
    setCounterName('')
    setDepartment('')
    setLocation('')
    setDescription('')
    setStatus('Active')
    setEditingId(null)
  }

  // ADD OR UPDATE COUNTER IN MYSQL
  async function handleAddCounter(event) {
    event.preventDefault()

    if (
      !counterNumber.trim() ||
      !counterName.trim() ||
      !department
    ) {
      showToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter counter number, counter name and department.'
      })
      return
    }

    if (!onSaveCounter) {
      showToast({
        type: 'error',
        title: 'Configuration Error',
        message: 'Counter save function is not connected in App.jsx.'
      })
      return
    }

    const selectedDepartment = departments.find(
      (item) => item.name === department
    )

    if (!selectedDepartment) {
      showToast({
        type: 'error',
        title: 'Invalid Department',
        message: 'Please select a valid department.'
      })
      return
    }

    const counterData = {
      id: editingId,
      counterNumber: counterNumber.trim(),
      name: counterName.trim(),
      department: department,
      departmentId: selectedDepartment.id,
      location: location.trim(),
      description: description.trim(),
      status: status
    }

    try {
      setSaving(true)

      await onSaveCounter(counterData, editingId !== null)
      resetCounterForm()
    } catch {
      // App.jsx displays detailed error toast cleanly
    } finally {
      setSaving(false)
    }
  }

  // LOAD COUNTER DETAILS INTO FORM
  function handleEditCounter(counter) {
    setEditingId(counter.id)
    setCounterNumber(counter.counterNumber || '')
    setCounterName(counter.name || '')
    setDepartment(
      counter.department?.name || counter.department || ''
    )
    setLocation(counter.location || '')
    setDescription(counter.description || '')
    setStatus(counter.status || 'Active')
  }

  // ASSIGN STAFF TO COUNTER IN MYSQL
  async function handleAssignStaff(event) {
    event.preventDefault()

    if (!selectedStaffId || !assignedCounter) {
      showToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please select a staff member and a counter.'
      })
      return
    }

    const counterExists = eligibleCountersForStaff.some(
      (item) => item.name === assignedCounter
    )

    if (!counterExists) {
      showToast({
        type: 'error',
        title: 'Counter Unavailable',
        message: 'Selected counter does not match the staff department or is inactive.'
      })
      return
    }

    if (!onAssignStaffToCounter) {
      showToast({
        type: 'error',
        title: 'Configuration Error',
        message: 'Staff counter assignment callback is not connected.'
      })
      return
    }

    try {
      setAssigning(true)
      await onAssignStaffToCounter(Number(selectedStaffId), assignedCounter)
      showToast({
        type: 'success',
        title: 'Staff Assigned',
        message: `${selectedStaffMember?.fullName || 'Staff'} assigned to ${assignedCounter} in MySQL.`
      })
      setSelectedStaffId('')
      setAssignedCounter('')
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Assignment Failed',
        message: error.message || 'Unable to assign counter.'
      })
    } finally {
      setAssigning(false)
    }
  }

  // OPEN DELETE CONFIRMATION
  function requestDeleteCounter(counter) {
    setConfirmState({
      open: true,
      type: 'counter',
      target: counter
    })
  }

  function requestRemoveAssignment(staff) {
    setConfirmState({
      open: true,
      type: 'assignment',
      target: staff
    })
  }

  // CONFIRM DELETE OR REMOVE ASSIGNMENT
  async function handleConfirmDialog() {
    const target = confirmState.target

    if (!target) return

    if (confirmState.type === 'counter') {
      if (!onDeleteCounter) {
        showToast({
          type: 'error',
          title: 'Configuration Error',
          message: 'Counter delete function is not connected in App.jsx.'
        })
        return
      }

      try {
        await onDeleteCounter(target)

        if (editingId === target.id) {
          resetCounterForm()
        }

        if (assignedCounter === target.name) {
          setAssignedCounter('')
        }
      } catch {
        // App.jsx displays delete error toast cleanly
      }
    } else if (confirmState.type === 'assignment') {
      try {
        await onRemoveStaffAssignment?.(target.staffId || target.id)
        showToast({
          type: 'warning',
          title: 'Assignment Removed',
          message: `${target.staffName} unassigned from ${target.counterName} in MySQL.`
        })
      } catch {
        // App.jsx displays error toast cleanly
      }
    }

    setConfirmState({
      open: false,
      type: null,
      target: null
    })
  }

  const navItems = [
    {
      label: 'Dashboard',
      icon: LayoutDashboard,
      active: false,
      onClick: onBack
    },
    {
      label: 'Counter Management',
      icon: Monitor,
      active: true,
      badge: counters.length > 0 ? counters.length : null,
      onClick: () => {}
    },
    ...(onManageStaff ? [{
      label: 'Staff Management',
      icon: Users,
      active: false,
      badge: staffCount > 0 ? staffCount : null,
      onClick: onManageStaff
    }] : []),
    ...(onManageDepartments ? [{
      label: 'Department Management',
      icon: Building2,
      active: false,
      badge: departments.length > 0 ? departments.length : null,
      onClick: onManageDepartments
    }] : []),
    ...(onViewReports ? [{
      label: 'Queue Reports',
      icon: BarChart3,
      active: false,
      onClick: onViewReports
    }] : [])
  ]

  return (
    <PortalLayout
      brandTitle="SmartQueue Admin"
      roleLabel="Administrator"
      roleIcon={Shield}
      breadcrumb="Administration / Counter Management"
      pageTitle="Counter Management"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Counter Management</h1>
          <p>Manage government service centre counters.</p>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          Back to Home
        </button>
      </div>

      {/* STATISTICS */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Available Counters</div>
            <div className="stat-card-value">
              <AnimatedCounter value={counters.length} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Monitor size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Staff Assignments</div>
            <div className="stat-card-value">
              <AnimatedCounter value={staffAssignments.length} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Users size={21} />
          </div>
        </div>
      </div>

      {/* COUNTER FORM AND STAFF ASSIGNMENT */}
      <div className="two-col-layout" style={{ marginBottom: 24 }}>
        <div className="surface-panel highlight-border">
          <div className="panel-header">
            <h2>
              <PlusCircle
                size={18}
                style={{ color: 'var(--teal-400)' }}
              />
              {editingId !== null ? 'Edit Counter' : 'Add New Counter'}
            </h2>

            {editingId !== null && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetCounterForm}
              >
                <X size={14} />
                Cancel
              </button>
            )}
          </div>

          <form className="form-stack" onSubmit={handleAddCounter}>
            <div className="form-group">
              <label htmlFor="counter-number">Counter Number</label>
              <input
                id="counter-number"
                className="form-control"
                type="text"
                placeholder="Example: C01"
                value={counterNumber}
                onChange={(event) => setCounterNumber(event.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="counter-name">Counter Name</label>
              <input
                id="counter-name"
                className="form-control"
                type="text"
                placeholder="Enter Counter Name"
                value={counterName}
                onChange={(event) => setCounterName(event.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="counter-dept">Department</label>
              <select
                id="counter-dept"
                className="form-control"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
              >
                <option value="">Select Department</option>
                {departments
                  .filter(
                    (item) =>
                      item.status === 'Active' ||
                      item.name === department
                  )
                  .map((dept) => (
                    <option key={dept.id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="counter-location">Location</label>
              <input
                id="counter-location"
                className="form-control"
                type="text"
                placeholder="Example: Ground Floor"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="counter-description">Description</label>
              <input
                id="counter-description"
                className="form-control"
                type="text"
                placeholder="Enter counter description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="counter-status">Status</label>
              <select
                id="counter-status"
                className="form-control"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="spin-icon" aria-hidden="true" />
                  Saving...
                </>
              ) : editingId !== null ? (
                <>
                  <Edit3 size={16} />
                  Update Counter
                </>
              ) : (
                <>
                  <PlusCircle size={16} />
                  Add Counter
                </>
              )}
            </button>
          </form>
        </div>

        {/* STAFF ASSIGNMENT */}
        <div className="surface-panel">
          <div className="panel-header">
            <h2>
              <UserPlus
                size={18}
                style={{ color: 'var(--teal-400)' }}
              />
              Assign Staff to Counter
            </h2>
          </div>

          <form className="form-stack" onSubmit={handleAssignStaff}>
            <div className="form-group">
              <label htmlFor="staff-select">Staff Member</label>
              <select
                id="staff-select"
                className="form-control"
                value={selectedStaffId}
                onChange={(event) => {
                  setSelectedStaffId(event.target.value)
                  setAssignedCounter('')
                }}
              >
                <option value="">Select Staff Member</option>
                {staffMembers.map((member) => (
                  <option key={member.id} value={String(member.id)}>
                    {member.fullName} ({member.employeeId}) — {member.department}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="assign-counter">Counter</label>
              <select
                id="assign-counter"
                className="form-control"
                value={assignedCounter}
                onChange={(event) => setAssignedCounter(event.target.value)}
                disabled={!selectedStaffId}
              >
                <option value="">
                  {selectedStaffId ? 'Select Counter' : 'Select staff member first'}
                </option>
                {eligibleCountersForStaff.map((counter) => (
                  <option key={counter.id} value={counter.name}>
                    {counter.name} ({counter.department})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-secondary btn-full"
              disabled={assigning}
            >
              {assigning ? (
                <>
                  <Loader2 size={16} className="spin-icon" aria-hidden="true" />
                  Assigning...
                </>
              ) : (
                <>
                  <UserCheck size={16} aria-hidden="true" />
                  Assign Staff
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* COUNTER LIST AND STAFF ASSIGNMENTS */}
      <div className="two-col-layout">
        <div className="surface-panel">
          <div className="panel-header">
            <h2>
              <Monitor
                size={18}
                style={{ color: 'var(--teal-400)' }}
              />
              Available Counters
            </h2>
            <span className="sidebar-badge">{counters.length}</span>
          </div>

          {counters.length === 0 ? (
            <EmptyState
              icon={Monitor}
              title="No Counters Available"
              message="Add a service counter using the form above."
            />
          ) : (
            <div className="form-stack">
              {counters.map((counter) => (
                <div className="token-card-item" key={counter.id}>
                  <div className="token-card-top">
                    <h3 style={{ fontSize: 17 }}>
                      {counter.name}
                    </h3>
                    <StatusBadge status={counter.status || 'Active'} />
                  </div>

                  <div className="token-card-meta">
                    <div>
                      <span>Counter Number:</span> {counter.counterNumber}
                    </div>
                    <div>
                      <span>Department:</span>{' '}
                      {counter.department?.name || counter.department}
                    </div>
                    <div>
                      <span>Location:</span> {counter.location || 'Not specified'}
                    </div>
                    <div>
                      <span>Status:</span> {counter.status || 'Active'}
                    </div>
                  </div>

                  <div className="token-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleEditCounter(counter)}
                    >
                      <Edit3 size={14} />
                      Edit Counter
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => requestDeleteCounter(counter)}
                    >
                      <Trash2 size={14} />
                      Delete Counter
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* STAFF ASSIGNMENTS */}
        <div className="surface-panel">
          <div className="panel-header">
            <h2>
              <Users
                size={18}
                style={{ color: 'var(--teal-400)' }}
              />
              Staff Assignments
            </h2>
            <span className="sidebar-badge">
              {staffAssignments.length}
            </span>
          </div>

          {staffAssignments.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No Staff Assigned"
              message="No staff members assigned yet."
            />
          ) : (
            <div className="form-stack">
              {staffAssignments.map((staff) => (
                <div className="token-card-item" key={staff.id}>
                  <div className="token-card-top">
                    <h3 style={{ fontSize: 17 }}>
                      {staff.staffName}
                    </h3>
                    <StatusBadge status="Active" />
                  </div>

                  <div className="token-card-meta">
                    <div>
                      <span>Assigned Counter:</span> {staff.counterName}
                    </div>
                  </div>

                  <div className="token-card-actions">
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => requestRemoveAssignment(staff)}
                    >
                      <UserMinus size={14} />
                      Remove Assignment
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.type === 'counter'
            ? 'Delete Service Counter?'
            : 'Remove Staff Assignment?'
        }
        message={
          confirmState.type === 'counter' && confirmState.target
            ? `Are you sure you want to delete "${confirmState.target.name}" (${confirmState.target.department?.name || confirmState.target.department})? This action cannot be undone.`
            : confirmState.target
              ? `Remove ${confirmState.target.staffName} from ${confirmState.target.counterName}?`
              : ''
        }
        confirmLabel={
          confirmState.type === 'counter'
            ? 'Delete Counter'
            : 'Remove Assignment'
        }
        onCancel={() =>
          setConfirmState({
            open: false,
            type: null,
            target: null
          })
        }
        onConfirm={handleConfirmDialog}
      />
    </PortalLayout>
  )
}

export default CounterManagement
