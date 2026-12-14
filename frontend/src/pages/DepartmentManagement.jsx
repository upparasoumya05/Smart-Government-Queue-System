import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Building2,
  CheckCircle2,
  Edit3,
  Layers,
  LayoutDashboard,
  Loader2,
  Monitor,
  PlusCircle,
  Power,
  PowerOff,
  Shield,
  Trash2,
  Users,
  X
} from 'lucide-react'
import PortalLayout from '../components/PortalLayout'
import AnimatedCounter from '../components/AnimatedCounter'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/toastStore'

function DepartmentManagement({
  departments = [],
  counters = [],
  staffMembers = [],
  allTokens = [],
  onSaveDepartment,
  onDeleteDepartment,
  onToggleDepartmentStatus,
  onSaveService,
  onDeleteService,
  onToggleServiceStatus,
  onBack,
  onManageCounters,
  onManageStaff,
  onViewReports,
  onLogout,
  onHome
}) {
  const { showToast } = useToast()

  // Department Add/Edit modal
  const [deptModalOpen, setDeptModalOpen] = useState(false)
  const [editingDeptId, setEditingDeptId] = useState(null)
  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: '',
    status: 'Active'
  })
  const [deptErrors, setDeptErrors] = useState({})

  // Service Add/Edit modal
  const [serviceModalOpen, setServiceModalOpen] = useState(false)
  const [editingServiceMeta, setEditingServiceMeta] = useState(null) // { deptId, serviceId }
 const [serviceForm, setServiceForm] = useState({
  departmentId: '',
  name: '',
  status: 'Active',
  fee: 0
});
  const [serviceErrors, setServiceErrors] = useState({})

  // Confirmation & Dependency dialogs
  const [deleteDeptConfirm, setDeleteDeptConfirm] = useState(null)
  const [deptDependencyBlock, setDeptDependencyBlock] = useState(null)
  const [deleteServiceConfirm, setDeleteServiceConfirm] = useState(null)
  const [savingModal, setSavingModal] = useState(false)

  useEffect(() => {
    if (!deptModalOpen && !serviceModalOpen && !deptDependencyBlock) return
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (deptDependencyBlock) setDeptDependencyBlock(null)
      else if (serviceModalOpen) {
        setServiceModalOpen(false)
        setEditingServiceMeta(null)
      } else if (deptModalOpen) {
        setDeptModalOpen(false)
        setEditingDeptId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deptModalOpen, serviceModalOpen, deptDependencyBlock])

  // Dashboard stats
  const totalDepartments = departments.length
  const totalServices = departments.reduce((sum, d) => sum + d.services.length, 0)
  const activeDepartments = departments.filter((d) => d.status === 'Active').length
  const inactiveDepartments = departments.filter((d) => d.status !== 'Active').length

  function openAddDepartmentModal() {
    setEditingDeptId(null)
    setDeptErrors({})
    setDeptForm({
      name: '',
      code: '',
      description: '',
      status: 'Active'
    })
    setDeptModalOpen(true)
  }

  function openEditDepartmentModal(dept) {
    setEditingDeptId(dept.id)
    setDeptErrors({})
    setDeptForm({
      name: dept.name,
      code: dept.code,
      description: dept.description,
      status: dept.status
    })
    setDeptModalOpen(true)
  }

  function validateDeptForm() {
    const errors = {}
    const trimmedName = deptForm.name.trim()
    const trimmedCode = deptForm.code.trim().toUpperCase()
    const trimmedDesc = deptForm.description.trim()

    if (!trimmedName) {
      errors.name = 'Department name is required.'
    } else if (
      departments.some(
        (d) => d.id !== editingDeptId && d.name.trim().toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      errors.name = 'A department with this name already exists.'
    }

    if (!trimmedCode) {
      errors.code = 'Department code is required.'
    } else if (!/^[A-Z0-9]{2,6}$/.test(trimmedCode)) {
      errors.code = 'Code must be 2-6 uppercase letters or digits (e.g., MS, RT).'
    } else if (
      departments.some(
        (d) => d.id !== editingDeptId && d.code.trim().toUpperCase() === trimmedCode
      )
    ) {
      errors.code = 'This department code is already in use.'
    }

    if (!trimmedDesc) {
      errors.description = 'Department description is required.'
    }

    setDeptErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleDeptSubmit(event) {
    event.preventDefault()
    if (!validateDeptForm()) {
      showToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fix the highlighted department fields.'
      })
      return
    }

    const payload = {
      id: editingDeptId || Date.now(),
      name: deptForm.name.trim(),
      code: deptForm.code.trim().toUpperCase(),
      description: deptForm.description.trim(),
      status: deptForm.status
    }

    try {
      setSavingModal(true)
      await onSaveDepartment(payload, editingDeptId !== null)
      setDeptModalOpen(false)
      setEditingDeptId(null)
    } catch {
      // App.jsx handles error toast; keep modal open cleanly
    } finally {
      setSavingModal(false)
    }
  }

  function requestDeleteDepartment(dept) {
    const serviceCount = dept.services.length
    const counterCount = counters.filter((c) => c.department === dept.name).length
    const staffCount = staffMembers.filter((s) => s.department === dept.name).length
    const tokenCount = allTokens.filter((t) => t.department === dept.name).length

    if (serviceCount > 0 || counterCount > 0 || staffCount > 0 || tokenCount > 0) {
      setDeptDependencyBlock({
        dept,
        serviceCount,
        counterCount,
        staffCount,
        tokenCount
      })
      return
    }

    setDeleteDeptConfirm(dept)
  }

  function openAddServiceModal(deptId) {
    setEditingServiceMeta(null)
    setServiceErrors({})
    setServiceForm({
      departmentId: String(deptId || (departments[0]?.id ?? '')),
      name: '',
      status: 'Active',
      fee: 0
    })
    setServiceModalOpen(true)
  }

  function openEditServiceModal(deptId, service) {
    setEditingServiceMeta({ deptId, serviceId: service.id })
    setServiceErrors({})
    setServiceForm({
      departmentId: String(deptId),
      name: service.name,
      status: service.status,
      fee: service.fee ?? 0
    })
    setServiceModalOpen(true)
  }

  function validateServiceForm() {
    const errors = {}
    const trimmedName = serviceForm.name.trim()
    const targetDeptId = Number(serviceForm.departmentId)
    const targetDept = departments.find((d) => d.id === targetDeptId)

    if (!targetDept) {
      errors.departmentId = 'Please select a valid department.'
    }

    if (!trimmedName) {
      errors.name = 'Service name is required.'
    } else if (targetDept) {
      const duplicate = targetDept.services.some(
        (s) =>
          s.id !== editingServiceMeta?.serviceId &&
          s.name.trim().toLowerCase() === trimmedName.toLowerCase()
      )
      if (duplicate) {
        errors.name = `Service "${trimmedName}" already exists in ${targetDept.name}.`
      }
    }

    setServiceErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleServiceSubmit(event) {
    event.preventDefault()
    if (!validateServiceForm()) {
      showToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fix the highlighted service fields.'
      })
      return
    }

    const targetDeptId = Number(serviceForm.departmentId)
    const servicePayload = {
      id: editingServiceMeta?.serviceId || Date.now(),
      name: serviceForm.name.trim(),
      status: serviceForm.status,
      fee: Number(serviceForm.fee) || 0
    }

    try {
      setSavingModal(true)
      await onSaveService({
        sourceDeptId: editingServiceMeta?.deptId ?? targetDeptId,
        targetDeptId,
        service: servicePayload,
        isEdit: editingServiceMeta !== null
      })

      setServiceModalOpen(false)
      setEditingServiceMeta(null)
    } catch {
      // App.jsx displays detailed error toast; keep modal open
    } finally {
      setSavingModal(false)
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
      active: false,
      badge: staffMembers.length > 0 ? staffMembers.length : null,
      onClick: onManageStaff
    },
    {
      label: 'Department Management',
      icon: Building2,
      active: true,
      badge: departments.length > 0 ? departments.length : null,
      onClick: () => {}
    },
    {
      label: 'Queue Reports',
      icon: BarChart3,
      active: false,
      onClick: onViewReports
    }
  ]

  return (
    <PortalLayout
      brandTitle="SmartQueue Admin"
      roleLabel="Administrator"
      roleIcon={Shield}
      breadcrumb="Administration / Department Management"
      pageTitle="Department Management"
      navItems={navItems}
      onLogout={onLogout}
      onHome={onHome}
    >
      <div className="page-hero-header">
        <div>
          <h1>Department Management</h1>
          <p>Manage government departments, service catalogs, codes, and availability.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Admin Dashboard
          </button>
          {departments.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => openAddServiceModal(departments[0].id)}
            >
              <Layers size={16} />
              Add Service
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddDepartmentModal}
          >
            <PlusCircle size={17} />
            Add New Department
          </button>
        </div>
      </div>

      {/* Department Dashboard Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Total Departments</div>
            <div className="stat-card-value">
              <AnimatedCounter value={totalDepartments} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Building2 size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Total Services</div>
            <div className="stat-card-value">
              <AnimatedCounter value={totalServices} />
            </div>
          </div>
          <div className="stat-card-icon">
            <Layers size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Active Departments</div>
            <div className="stat-card-value">
              <AnimatedCounter value={activeDepartments} />
            </div>
          </div>
          <div className="stat-card-icon">
            <CheckCircle2 size={21} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-card-label">Inactive Departments</div>
            <div className="stat-card-value">
              <AnimatedCounter value={inactiveDepartments} />
            </div>
          </div>
          <div className="stat-card-icon">
            <PowerOff size={21} />
          </div>
        </div>
      </div>

      {/* Departments & Services Cards */}
      {departments.length === 0 ? (
        <div className="surface-panel">
          <EmptyState
            icon={Building2}
            title="No Departments Configured"
            message="Add a government department to configure services and token generation."
            actionLabel="Add New Department"
            onAction={openAddDepartmentModal}
          />
        </div>
      ) : (
        <div className="dept-cards-grid">
          {departments.map((dept) => {
            const deptTokenCount = allTokens.filter((t) => t.department === dept.name).length
            return (
              <article className="dept-card" key={dept.id}>
                <div className="dept-card-header">
                  <div>
                    <div className="dept-title-row">
                      <h2 style={{ fontSize: 19 }}>{dept.name}</h2>
                      <span className="dept-code-badge">{dept.code}</span>
                    </div>
                  </div>
                  <StatusBadge status={dept.status} />
                </div>

                <p className="dept-description">{dept.description}</p>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--text-muted)' }}>
                  <span>
                    Services: <strong style={{ color: 'var(--text-primary)' }}>{dept.services.length}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Tokens Recorded: <strong style={{ color: 'var(--text-primary)' }}>{deptTokenCount}</strong>
                  </span>
                </div>

                {/* Services under department */}
                <div className="dept-services-box">
                  <div className="dept-services-header">
                    <h4>Services ({dept.services.length})</h4>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openAddServiceModal(dept.id)}
                    >
                      <PlusCircle size={13} />
                      Add Service
                    </button>
                  </div>

                  {dept.services.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--text-dim)', padding: '8px 4px' }}>
                      No services assigned to this department yet.
                    </div>
                  ) : (
                    <div className="service-list">
                      {dept.services.map((service) => (
                        <div className="service-row" key={service.id}>
                          <div className="service-row-info">
                            <span className="service-row-name" title={service.name}>
                              {service.name}
                            </span>
                            <StatusBadge status={service.status} />
                          </div>

                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-action-btn"
                              title="Edit Service"
                              aria-label={`Edit Service ${service.name}`}
                              onClick={() => openEditServiceModal(dept.id, service)}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-action-btn warning"
                              title={service.status === 'Active' ? 'Deactivate Service' : 'Activate Service'}
                              aria-label={`${service.status === 'Active' ? 'Deactivate' : 'Activate'} Service ${service.name}`}
                              onClick={() => onToggleServiceStatus(dept.id, service.id)}
                            >
                              {service.status === 'Active' ? <PowerOff size={14} /> : <Power size={14} />}
                            </button>
                            <button
                              type="button"
                              className="icon-action-btn danger"
                              title="Delete Service"
                              aria-label={`Delete Service ${service.name}`}
                              onClick={() => setDeleteServiceConfirm({ dept, service })}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="dept-card-footer">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-label={`Edit Department ${dept.name}`}
                      onClick={() => openEditDepartmentModal(dept)}
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-warning btn-sm"
                      aria-label={`${dept.status === 'Active' ? 'Deactivate' : 'Activate'} Department ${dept.name}`}
                      onClick={() => onToggleDepartmentStatus(dept.id)}
                    >
                      {dept.status === 'Active' ? <PowerOff size={14} /> : <Power size={14} />}
                      {dept.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    aria-label={`Delete Department ${dept.name}`}
                    onClick={() => requestDeleteDepartment(dept)}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Add / Edit Department Modal */}
      {deptModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dept-modal-title"
        >
          <div className="modal-dialog-lg">
            <div className="modal-title-bar">
              <h2 id="dept-modal-title">
                <Building2 size={19} style={{ color: 'var(--teal-400)' }} />
                {editingDeptId !== null ? 'Edit Department' : 'Add New Department'}
              </h2>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Close department modal"
                onClick={() => setDeptModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleDeptSubmit} noValidate>
              <div className="modal-grid-2">
                <div className="form-group">
                  <label htmlFor="dept-name">Department Name</label>
                  <input
                    id="dept-name"
                    className="form-control"
                    type="text"
                    placeholder="e.g. Transport Services"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                  {deptErrors.name && <span className="field-error">{deptErrors.name}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="dept-code">Department Code</label>
                  <input
                    id="dept-code"
                    className="form-control"
                    type="text"
                    maxLength="6"
                    placeholder="e.g. RT"
                    value={deptForm.code}
                    onChange={(e) =>
                      setDeptForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                    }
                    required
                  />
                  {deptErrors.code && <span className="field-error">{deptErrors.code}</span>}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="dept-desc">Department Description</label>
                <input
                  id="dept-desc"
                  className="form-control"
                  type="text"
                  placeholder="Describe citizen services offered by this department"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
                  required
                />
                {deptErrors.description && (
                  <span className="field-error">{deptErrors.description}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="dept-status">Status</label>
                <select
                  id="dept-status"
                  className="form-control"
                  value={deptForm.status}
                  onChange={(e) => setDeptForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="modal-actions" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setDeptModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingModal}>
                  {savingModal ? (
                    <>
                      <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                      Saving...
                    </>
                  ) : editingDeptId !== null ? (
                    'Update Department'
                  ) : (
                    'Save Department'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {serviceModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
        >
          <div className="modal-dialog" style={{ borderColor: 'var(--border-teal)' }}>
            <div className="modal-title-bar">
              <h2 id="service-modal-title">
                <Layers size={18} style={{ color: 'var(--teal-400)' }} />
                {editingServiceMeta !== null ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                className="icon-action-btn"
                aria-label="Close service modal"
                onClick={() => setServiceModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleServiceSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="service-dept-select">Assign to Department</label>
                <select
                  id="service-dept-select"
                  className="form-control"
                  value={serviceForm.departmentId}
                  onChange={(e) =>
                    setServiceForm((p) => ({ ...p, departmentId: e.target.value }))
                  }
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
                {serviceErrors.departmentId && (
                  <span className="field-error">{serviceErrors.departmentId}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="service-name-input">Service Name</label>
                <input
                  id="service-name-input"
                  className="form-control"
                  type="text"
                  placeholder="e.g. Driving Licence Renewal"
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                {serviceErrors.name && (
                  <span className="field-error">{serviceErrors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="service-status-select">Service Status</label>
                <select
                  id="service-status-select"
                  className="form-control"
                  value={serviceForm.status}
                  onChange={(e) =>
                    setServiceForm((p) => ({ ...p, status: e.target.value }))
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="form-group">
  <label htmlFor="service-fee">Service Fee (₹)</label>
  <input
    id="service-fee"
    type="number"
    className="form-control"
    min="0"
    value={serviceForm.fee}
    onChange={(e) =>
      setServiceForm((p) => ({
        ...p,
        fee: e.target.value
      }))
    }
    placeholder="Enter service fee"
  />
</div>

              <div className="modal-actions" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setServiceModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingModal}>
                  {savingModal ? (
                    <>
                      <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                      Saving...
                    </>
                  ) : editingServiceMeta !== null ? (
                    'Update Service'
                  ) : (
                    'Save Service'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Department Dependency Block Dialog */}
      {deptDependencyBlock && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dept-dep-block-title"
        >
          <div className="modal-dialog">
            <div className="modal-header">
              <div className="modal-icon-danger">
                <AlertTriangle size={22} />
              </div>
              <h3 id="dept-dep-block-title">Cannot Delete Department</h3>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 10 }}>
                <strong style={{ color: 'var(--text-primary)' }}>
                  {deptDependencyBlock.dept.name}
                </strong>{' '}
                cannot be deleted because active dependencies exist:
              </p>
              <ul style={{ margin: '0 0 12px 18px', padding: 0, display: 'grid', gap: 4 }}>
                {deptDependencyBlock.serviceCount > 0 && (
                  <li>{deptDependencyBlock.serviceCount} configured service(s)</li>
                )}
                {deptDependencyBlock.tokenCount > 0 && (
                  <li>{deptDependencyBlock.tokenCount} historical/active queue token(s)</li>
                )}
                {deptDependencyBlock.counterCount > 0 && (
                  <li>{deptDependencyBlock.counterCount} assigned counter(s)</li>
                )}
                {deptDependencyBlock.staffCount > 0 && (
                  <li>{deptDependencyBlock.staffCount} assigned staff member(s)</li>
                )}
              </ul>
              <p>
                Remove dependent services/assignments first, or deactivate the department so existing token history stays intact.
              </p>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDeptDependencyBlock(null)}
              >
                Close
              </button>
              {deptDependencyBlock.dept.status === 'Active' && (
                <button
                  type="button"
                  className="btn btn-warning"
                  onClick={async () => {
                    try {
                      await onToggleDepartmentStatus(deptDependencyBlock.dept.id)
                      setDeptDependencyBlock(null)
                    } catch {
                      // App.jsx displays error toast
                    }
                  }}
                >
                  Deactivate Instead
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Safe Department Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteDeptConfirm)}
        title="Delete Department?"
        message={
          deleteDeptConfirm
            ? `Are you sure you want to permanently delete "${deleteDeptConfirm.name}" (${deleteDeptConfirm.code})?`
            : ''
        }
        confirmLabel="Delete Department"
        onCancel={() => setDeleteDeptConfirm(null)}
        onConfirm={async () => {
          if (!deleteDeptConfirm) return
          try {
            await onDeleteDepartment(deleteDeptConfirm.id)
            setDeleteDeptConfirm(null)
          } catch {
            // App.jsx displays error toast
          }
        }}
      />

      {/* Safe Service Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteServiceConfirm)}
        title="Remove Service?"
        message={
          deleteServiceConfirm
            ? `Remove "${deleteServiceConfirm.service.name}" from ${deleteServiceConfirm.dept.name}? Any previously generated tokens for this service will remain intact in reports and history.`
            : ''
        }
        confirmLabel="Delete Service"
        onCancel={() => setDeleteServiceConfirm(null)}
        onConfirm={async () => {
          if (!deleteServiceConfirm) return
          try {
            await onDeleteService(deleteServiceConfirm.dept.id, deleteServiceConfirm.service.id)
            setDeleteServiceConfirm(null)
          } catch {
            // App.jsx displays error toast
          }
        }}
      />
    </PortalLayout>
  )
}

export default DepartmentManagement
