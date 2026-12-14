import { useState, useEffect, useCallback } from 'react'
import {
  getDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
  getAllServices,
  addService,
  updateService,
  deleteService,
  getCounters,
  addCounter,
  updateCounter,
  deleteCounter,
  getAllStaff,
addStaff,
updateStaff,
deleteStaff,
updateStaffStatus,
assignStaffCounter,
removeStaffCounter,
  getCitizenNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getTokenHistory,
  getPortalSession,
  clearPortalSession,
  onAuthUnauthorized
} from './services/api'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Fingerprint,
  Headset,
  Landmark,
  Menu,
  Monitor,
  Shield,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
  UserCog,
  Wheat,
  X
} from 'lucide-react'

import Notifications from './pages/Notifications'
import Login from './pages/Login'
import Register from './pages/Register'
import CitizenDashboard from './pages/CitizenDashboard'
import GenerateToken from './pages/GenerateToken'
import TrackToken from './pages/TrackToken'
import TokenHistory from './pages/TokenHistory'
import ReceptionistDashboard from './pages/ReceptionistDashboard'
import ReceptionistLogin from './pages/ReceptionistLogin'
import WalkInToken from './pages/WalkInToken'
import WalkInQueue from './pages/WalkInQueue'
import CitizenAssistance from './pages/CitizenAssistance'
import StaffQueue from './pages/StaffQueue'
import StaffDashboard from './pages/StaffDashboard'
import StaffLogin from './pages/StaffLogin'
import CounterManagement from './pages/CounterManagement'
import AdminDashboard from './pages/AdminDashboard'
import AdminLogin from './pages/AdminLogin'
import StaffManagement from './pages/StaffManagement'
import DepartmentManagement from './pages/DepartmentManagement'
import QueueReports from './pages/QueueReports'

import AnimatedCounter from './components/AnimatedCounter'
import EmptyState from './components/EmptyState'
import StatusBadge from './components/StatusBadge'
import QueueProgress from './components/QueueProgress'
import { useToast } from './components/toastStore'

import './App.css'

function App() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { showToast } = useToast()

  // Application data states
  const [departments, setDepartments] = useState([])
  const [counters, setCounters] = useState([])
  const [staffMembers, setStaffMembers] = useState([])
  const [staffAssignments, setStaffAssignments] = useState([])
  const [walkInTokens, setWalkInTokens] = useState([])
  const [citizenArchiveTokens, setCitizenArchiveTokens] = useState([])
  const [notifications, setNotifications] = useState([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [currentToken, setCurrentToken] = useState(null)
  const [currentUser, setCurrentUser] = useState(() => getPortalSession('CITIZEN')?.user || null)
  const [currentReceptionist, setCurrentReceptionist] = useState(() => getPortalSession('RECEPTIONIST')?.user || null)
  const [currentStaff, setCurrentStaff] = useState(() => getPortalSession('STAFF')?.user || null)
  const [currentAdmin, setCurrentAdmin] = useState(() => getPortalSession('ADMIN')?.user || null)
  const [receptionistRefreshKey, setReceptionistRefreshKey] = useState(0)
  const [tokenHistory, setTokenHistory] = useState([])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!mobileMenuOpen) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen])

  // Handle expired or invalid JWT sessions cleanly across portals
  useEffect(() => {
    return onAuthUnauthorized((role, message) => {
      if (role === 'CITIZEN') {
        setCurrentUser(null)
        setCurrentToken(null)
        setTokenHistory([])
        setNotifications([])
        setUnreadNotificationCount(0)
      } else if (role === 'RECEPTIONIST') {
        setCurrentReceptionist(null)
      } else if (role === 'STAFF') {
        setCurrentStaff(null)
      } else if (role === 'ADMIN') {
        setCurrentAdmin(null)
        setStaffMembers([])
        setStaffAssignments([])
        setCounters([])
      }

      showToast({
        type: 'warning',
        title: 'Session Expired',
        message: message || 'Please log in again.'
      })
    })
  }, [showToast])

  // Load admin-protected staff directory when Admin session is active
  useEffect(() => {
    if (!currentAdmin) return undefined

    let cancelled = false

    const loadStaff = async () => {
      try {
        const data = await getAllStaff()
        if (cancelled) return

        const formattedStaff = data.map((staff) => ({
          id: staff.id,
          employeeId: staff.employeeId,
          fullName: staff.fullName,
          email: staff.email,
          mobile: staff.mobile,
          role: staff.role,
          department: staff.department?.name || '',
          departmentId: staff.department?.id,
          assignedCounter: staff.counter?.name || '',
          assignedCounterId: staff.counter?.id || null,
          status: staff.status || 'Active'
        }))

        setStaffMembers(formattedStaff)
        setStaffAssignments(
          formattedStaff
            .filter((staff) => staff.assignedCounter && staff.status === 'Active')
            .map((staff) => ({
              id: staff.id,
              staffId: staff.id,
              staffName: staff.fullName,
              counterName: staff.assignedCounter
            }))
        )
      } catch (error) {
        console.error('Unable to load staff:', error)
      }
    }

    loadStaff()
    return () => {
      cancelled = true
    }
  }, [currentAdmin])

  const loadCitizenNotifications = useCallback(
    async (citizenId, { silent = false } = {}) => {
      if (!citizenId) return

      try {
        if (!silent) setNotificationsLoading(true)
        const data = await getCitizenNotifications(citizenId)
        setNotifications(data.notifications || [])
        setUnreadNotificationCount(data.unreadCount ?? 0)
      } catch (error) {
        console.error('Unable to load notifications:', error)
        if (!silent) {
          showToast({
            type: 'error',
            title: 'Notification Sync Failed',
            message: error.message || 'Could not load notifications.'
          })
        }
      } finally {
        if (!silent) setNotificationsLoading(false)
      }
    },
    [showToast]
  )

  useEffect(() => {
    const citizenId = currentUser?.id
    if (!citizenId) return undefined

    let cancelled = false

    const syncNotifications = async () => {
      try {
        const data = await getCitizenNotifications(citizenId)
        if (!cancelled) {
          setNotifications(data.notifications || [])
          setUnreadNotificationCount(data.unreadCount ?? 0)
        }
      } catch (error) {
        console.error('Unable to load notifications:', error)
      }
    }

    syncNotifications()

    const intervalId = setInterval(syncNotifications, 10000)

    return () => {
      cancelled = true
      clearInterval(intervalId)
    }
  }, [currentUser?.id])

  // Hydrate citizen tokenHistory and active currentToken directly from MySQL
  useEffect(() => {
    const citizenId = currentUser?.id
    if (!citizenId) return undefined

    let cancelled = false

    const syncCitizenTokens = async () => {
      try {
        const data = await getTokenHistory(citizenId)
        if (cancelled || !Array.isArray(data)) return

        const formatted = data.map((t) => ({
          id: t.id,
          number: t.tokenNumber,
          department: t.departmentName,
          service: t.serviceName,
          type: t.tokenType,
          status: t.status || 'Waiting',
          createdAt: t.createdAt
        }))

        setTokenHistory(formatted)
        const latestActive = formatted.find((t) =>
          ['Waiting', 'Called', 'In Progress'].includes(t.status)
        )
        setCurrentToken(latestActive || null)
      } catch (error) {
        console.error('Unable to sync citizen token history:', error)
      }
    }

    syncCitizenTokens()
    return () => {
      cancelled = true
    }
  }, [currentUser?.id, pathname])

  useEffect(() => {
    const citizenId = currentUser?.id
    if (
      !citizenId ||
      (pathname !== '/citizen' && pathname !== '/notifications')
    ) {
      return undefined
    }

    let cancelled = false

    const syncOnNavigate = async () => {
      try {
        const data = await getCitizenNotifications(citizenId)
        if (!cancelled) {
          setNotifications(data.notifications || [])
          setUnreadNotificationCount(data.unreadCount ?? 0)
        }
      } catch (error) {
        console.error('Unable to refresh notifications on navigation:', error)
      }
    }

    syncOnNavigate()

    return () => {
      cancelled = true
    }
  }, [pathname, currentUser?.id])

  const handleMarkNotificationRead = async (notificationId) => {
    if (!currentUser?.id) return
    try {
      const result = await markNotificationAsRead(notificationId, currentUser.id)
      const updatedItem = result.notification

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? updatedItem || { ...item, isRead: true }
            : item
        )
      )
      setUnreadNotificationCount((previous) =>
        typeof result.unreadCount === 'number'
          ? result.unreadCount
          : Math.max(0, previous - 1)
      )
    } catch (error) {
      console.error('Mark notification read failed:', error)
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: error.message || 'Could not mark notification as read.'
      })
    }
  }

  const handleMarkAllNotificationsRead = async () => {
    if (!currentUser?.id) return
    try {
      const result = await markAllNotificationsAsRead(currentUser.id)
      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      )
      setUnreadNotificationCount(0)
      showToast({
        type: 'success',
        title: 'Notifications Updated',
        message: result.message || 'All notifications marked as read.'
      })
    } catch (error) {
      console.error('Mark all notifications read failed:', error)
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: error.message || 'Could not update notifications.'
      })
    }
  }

  const handleCitizenLogout = () => {
    clearPortalSession('CITIZEN')
    setCurrentUser(null)
    setCurrentToken(null)
    setTokenHistory([])
    setNotifications([])
    setUnreadNotificationCount(0)
    navigate('/')
  }

  const handleReceptionistLogout = () => {
    clearPortalSession('RECEPTIONIST')
    setCurrentReceptionist(null)
    navigate('/')
  }

  const handleStaffLogout = () => {
    clearPortalSession('STAFF')
    setCurrentStaff(null)
    navigate('/')
  }

  const handleAdminLogout = () => {
    clearPortalSession('ADMIN')
    setCurrentAdmin(null)
    setStaffMembers([])
    setStaffAssignments([])
    setCounters([])
    navigate('/')
  }

  // Load departments and services from backend
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await getDepartments()
        console.log('Departments from API:', data)

        let servicesData = []

        try {
          servicesData = await getAllServices()
          console.log('Services from API:', servicesData)
        } catch (serviceError) {
          console.error('Unable to load services:', serviceError)
        }

        const formattedDepartments = data.map((dept) => ({
          id: dept.id,
          name: dept.name,
          code: dept.code || (
            dept.name === 'MeeSeva' ? 'MS' :
            dept.name === 'Aadhaar Services' ? 'AD' :
            dept.name === 'Civil Supplies' ? 'CS' : 'OT'
          ),
          description: dept.description || '',
          status: dept.status || 'Active',
          services: servicesData
            .filter((service) =>
              Number(service.department?.id) === Number(dept.id)
            )
            .map((service) => ({
              id: service.id,
              name: service.name,
              status: service.status || 'Active',
              description: service.description || '',
              fee: service.fee || 0
            }))
        }))

        console.log('Final departments:', formattedDepartments)
        setDepartments(formattedDepartments)
      } catch (error) {
        console.error('Unable to load departments:', error)
      }
    }

    loadDepartments()
  }, [])

  // Load counters from backend when an Admin session is active
  useEffect(() => {
    if (!currentAdmin) return undefined

    let cancelled = false

    const loadCounters = async () => {
      try {
        const data = await getCounters('ADMIN')
        if (cancelled) return

        const formattedCounters = data.map((counter) => ({
          id: counter.id,
          counterNumber: counter.counterNumber,
          name: counter.name,
          department: counter.department?.name || '',
          departmentId: counter.department?.id,
          location: counter.location || '',
          description: counter.description || '',
          status: counter.status || 'Active'
        }))

        setCounters(formattedCounters)
      } catch (error) {
        console.error('Unable to load counters:', error)
      }
    }

    loadCounters()
    return () => {
      cancelled = true
    }
  }, [currentAdmin])

  // Combined tokens for reporting and dependency checks
  const allTokens = [...citizenArchiveTokens, ...walkInTokens]

  // ==========================================
  // DEPARTMENT MANAGEMENT
  // ==========================================

  const handleSaveDepartment = async (deptData, isEdit) => {
    const departmentPayload = {
      name: deptData.name,
      code: deptData.code,
      description: deptData.description,
      status: deptData.status || 'Active'
    }

    try {
      if (isEdit) {
        const existing = departments.find((d) => d.id === deptData.id)

        const savedDepartment = await updateDepartment(
          deptData.id,
          departmentPayload
        )

        setDepartments((previous) =>
          previous.map((item) =>
            item.id === deptData.id
              ? { ...savedDepartment, services: item.services || [] }
              : item
          )
        )

        if (existing && existing.name !== savedDepartment.name) {
          setCounters((previous) =>
            previous.map((counter) =>
              counter.department === existing.name
                ? { ...counter, department: savedDepartment.name }
                : counter
            )
          )

          setStaffMembers((previous) =>
            previous.map((staff) =>
              staff.department === existing.name
                ? { ...staff, department: savedDepartment.name }
                : staff
            )
          )
        }

        showToast({
          type: 'success',
          title: 'Department Updated',
          message: `${savedDepartment.name} updated successfully.`
        })
      } else {
        const savedDepartment = await addDepartment(departmentPayload)

        setDepartments((previous) => [
          ...previous,
          { ...savedDepartment, services: [] }
        ])

        showToast({
          type: 'success',
          title: 'Department Added',
          message: `${savedDepartment.name} created successfully.`
        })
      }
    } catch (error) {
      console.error('Department Save Error:', error)
      showToast({
        type: 'error',
        title: 'Department Save Failed',
        message: error.message || 'Unable to save department. Please try again.'
      })
      throw error
    }
  }

  const handleDeleteDepartment = async (deptId) => {
    try {
      await deleteDepartment(deptId)

      setDepartments((previous) =>
        previous.filter((department) => department.id !== deptId)
      )

      showToast({
        type: 'success',
        title: 'Department Deleted',
        message: 'Department deleted successfully.'
      })
    } catch (error) {
      console.error('Department Delete Error:', error)
      showToast({
        type: 'error',
        title: 'Delete Failed',
        message: error.message || 'Unable to delete department.'
      })
      throw error
    }
  }

  const handleToggleDepartmentStatus = async (deptId) => {
    const department = departments.find((d) => d.id === deptId)
    if (!department) return

    const newStatus =
      department.status === 'Active' ? 'Inactive' : 'Active'

    try {
      const updatedDepartment = await updateDepartment(deptId, {
        name: department.name,
        code: department.code,
        description: department.description,
        status: newStatus
      })

      setDepartments((previous) =>
        previous.map((item) =>
          item.id === deptId
            ? { ...updatedDepartment, services: item.services || [] }
            : item
        )
      )

      showToast({
        type: 'info',
        title: 'Department Status Updated',
        message: `${updatedDepartment.name} is now ${newStatus}.`
      })
    } catch (error) {
      console.error('Department Status Error:', error)
      showToast({
        type: 'error',
        title: 'Status Update Failed',
        message: error.message || 'Unable to update department status.'
      })
      throw error
    }
  }

  // ==========================================
  // SERVICE MANAGEMENT
  // ==========================================

  const handleSaveService = async ({
    sourceDeptId,
    targetDeptId,
    service,
    isEdit
  }) => {
    try {
      const payload = {
        name: service.name,
        status: service.status,
        description: service.description || '',
        fee: service.fee ?? 0
      }

      let savedService

      if (isEdit) {
        savedService = await updateService(
          service.id,
          payload,
          targetDeptId
        )
      } else {
        savedService = await addService(
          payload,
          targetDeptId
        )
      }

      setDepartments((previous) =>
        previous.map((dept) => {
          if (!isEdit && dept.id === targetDeptId) {
            return {
              ...dept,
              services: [...dept.services, savedService]
            }
          }

          if (
            isEdit &&
            sourceDeptId === targetDeptId &&
            dept.id === targetDeptId
          ) {
            return {
              ...dept,
              services: dept.services.map((s) =>
                s.id === savedService.id ? savedService : s
              )
            }
          }

          if (isEdit && sourceDeptId !== targetDeptId) {
            if (dept.id === sourceDeptId) {
              return {
                ...dept,
                services: dept.services.filter(
                  (s) => s.id !== service.id
                )
              }
            }

            if (dept.id === targetDeptId) {
              return {
                ...dept,
                services: [...dept.services, savedService]
              }
            }
          }

          return dept
        })
      )

      showToast({
        type: 'success',
        title: isEdit ? 'Service Updated' : 'Service Added',
        message: `${savedService.name} saved successfully.`
      })
    } catch (error) {
      console.error('Service Save Error:', error)
      showToast({
        type: 'error',
        title: 'Service Save Failed',
        message: error.message || 'Failed to save service'
      })
      throw error
    }
  }

  const handleDeleteService = async (deptId, serviceId) => {
    try {
      await deleteService(serviceId)

      setDepartments((previous) =>
        previous.map((dept) =>
          dept.id === deptId
            ? {
                ...dept,
                services: dept.services.filter(
                  (s) => s.id !== serviceId
                )
              }
            : dept
        )
      )

      showToast({
        type: 'success',
        title: 'Service Deleted',
        message: 'Service removed successfully.'
      })
    } catch (error) {
      console.error('Service Delete Error:', error)
      showToast({
        type: 'error',
        title: 'Delete Failed',
        message: error.message || 'Failed to delete service'
      })
      throw error
    }
  }

  const handleToggleServiceStatus = async (deptId, serviceId) => {
    try {
      const department = departments.find(
        (dept) => dept.id === deptId
      )

      const service = department?.services.find(
        (s) => s.id === serviceId
      )

      if (!service) return

      const updatedService = {
        ...service,
        status: service.status === 'Active' ? 'Inactive' : 'Active'
      }

      const savedService = await updateService(
        serviceId,
        updatedService,
        deptId
      )

      setDepartments((previous) =>
        previous.map((dept) =>
          dept.id === deptId
            ? {
                ...dept,
                services: dept.services.map((s) =>
                  s.id === serviceId ? savedService : s
                )
              }
            : dept
        )
      )

      showToast({
        type: 'info',
        title: 'Service Status Updated',
        message: `${savedService.name} is now ${savedService.status}.`
      })
    } catch (error) {
      console.error('Service Status Error:', error)
      showToast({
        type: 'error',
        title: 'Status Update Failed',
        message: error.message || 'Failed to update service status'
      })
      throw error
    }
  }
    // ==========================================
  // STAFF MANAGEMENT
  // ==========================================
// ==========================================
// STAFF MANAGEMENT - DATABASE INTEGRATION
// ==========================================

const formatStaff = (staff) => ({
  id: staff.id,
  employeeId: staff.employeeId,
  fullName: staff.fullName,
  email: staff.email,
  mobile: staff.mobile,
  role: staff.role,
  department: staff.department?.name || '',
  departmentId: staff.department?.id,
  assignedCounter: staff.counter?.name || '',
  assignedCounterId: staff.counter?.id || null,
  status: staff.status || 'Active'
});

// Add or update staff
const handleSaveStaff = async (staffData, isEdit) => {
  try {
    const department = departments.find(
      (d) => d.name === staffData.department
    );

    if (!department) {
      throw new Error('Please select a valid department.');
    }

    const counter = counters.find(
      (c) =>
        c.name === staffData.assignedCounter &&
        String(c.departmentId) === String(department.id)
    );

    const payload = {
      employeeId: staffData.employeeId,
      fullName: staffData.fullName,
      email: staffData.email,
      mobile: staffData.mobile,
      role: staffData.role,
      status: staffData.status || 'Active',
      ...(staffData.password ? { password: staffData.password } : {})
    };

    const savedStaff = isEdit
      ? await updateStaff(
          staffData.id,
          payload,
          department.id,
          counter?.id ?? null
        )
      : await addStaff(
          payload,
          department.id,
          counter?.id ?? null
        );

    const formatted = formatStaff(savedStaff);

    setStaffMembers((previous) =>
      isEdit
        ? previous.map((item) =>
            item.id === formatted.id ? formatted : item
          )
        : [...previous, formatted]
    );

    setStaffAssignments((previous) => {
      const remaining = previous.filter(
        (item) => item.staffId !== formatted.id
      );

      if (formatted.assignedCounter && formatted.status === 'Active') {
        remaining.push({
          id: formatted.id,
          staffId: formatted.id,
          staffName: formatted.fullName,
          counterName: formatted.assignedCounter
        });
      }

      return remaining;
    });

    showToast({
      type: 'success',
      title: isEdit ? 'Staff Updated' : 'Staff Added',
      message: `${formatted.fullName} saved successfully.`
    });

    return formatted;
  } catch (error) {
    console.error('Staff Save Error:', error);
    showToast({
      type: 'error',
      title: 'Staff Save Failed',
      message: error.message
    });
    throw error;
  }
};

// Delete staff
const handleDeleteStaff = async (staffId) => {
  try {
    await deleteStaff(staffId);

    setStaffMembers((previous) =>
      previous.filter((staff) => staff.id !== staffId)
    );

    setStaffAssignments((previous) =>
      previous.filter((item) => item.staffId !== staffId)
    );

    showToast({
      type: 'success',
      title: 'Staff Deleted',
      message: 'Staff member deleted successfully.'
    });
  } catch (error) {
    console.error('Staff Delete Error:', error);
    showToast({
      type: 'error',
      title: 'Delete Failed',
      message: error.message
    });
    throw error;
  }
};

// Activate or deactivate staff
const handleToggleStaffStatus = async (staffId) => {
  try {
    const target = staffMembers.find(
      (staff) => staff.id === staffId
    );

    if (!target) return;

    const newStatus =
      target.status === 'Active' ? 'Inactive' : 'Active';

    const savedStaff = await updateStaffStatus(staffId, newStatus);
    const formatted = formatStaff(savedStaff);

    setStaffMembers((previous) =>
      previous.map((staff) =>
        staff.id === staffId ? formatted : staff
      )
    );

    setStaffAssignments((previous) => {
      const remaining = previous.filter(
        (item) => item.staffId !== staffId
      );

      if (formatted.status === 'Active' && formatted.assignedCounter) {
        remaining.push({
          id: formatted.id,
          staffId: formatted.id,
          staffName: formatted.fullName,
          counterName: formatted.assignedCounter
        });
      }

      return remaining;
    });

  } catch (error) {
    console.error('Staff Status Error:', error);
    showToast({
      type: 'error',
      title: 'Status Update Failed',
      message: error.message
    });
    throw error;
  }
};

// Assign counter to staff
const handleAssignCounterToStaff = async (staffId, counterName) => {
  try {
    const target = staffMembers.find(
      (staff) => staff.id === staffId
    );

    if (!target) return;

    const counter = counters.find(
      (c) =>
        c.name === counterName &&
        String(c.departmentId) === String(target.departmentId)
    );

    if (!counter) {
      throw new Error('Please select a valid counter.');
    }

    const savedStaff = await assignStaffCounter(
      staffId,
      counter.id
    );

    const formatted = formatStaff(savedStaff);

    setStaffMembers((previous) =>
      previous.map((staff) =>
        staff.id === staffId ? formatted : staff
      )
    );

    setStaffAssignments((previous) => [
      ...previous.filter((item) => item.staffId !== staffId),
      {
        id: staffId,
        staffId,
        staffName: formatted.fullName,
        counterName: formatted.assignedCounter
      }
    ]);

  } catch (error) {
    console.error('Counter Assignment Error:', error);
    showToast({
      type: 'error',
      title: 'Assignment Failed',
      message: error.message
    });
    throw error;
  }
};

// Remove counter assignment
const handleRemoveCounterAssignment = async (staffId) => {
  try {
    const savedStaff = await removeStaffCounter(staffId);
    const formatted = formatStaff(savedStaff);

    setStaffMembers((previous) =>
      previous.map((staff) =>
        staff.id === staffId ? formatted : staff
      )
    );

    setStaffAssignments((previous) =>
      previous.filter((item) => item.staffId !== staffId)
    );

  } catch (error) {
    console.error('Remove Assignment Error:', error);
    showToast({
      type: 'error',
      title: 'Assignment Removal Failed',
      message: error.message
    });
    throw error;
  }
};
  // ==========================================
  // COUNTER ASSIGNMENT MANAGEMENT
  // ==========================================

  const handleCounterRenamed = (oldName, newName) => {
    setStaffAssignments((previous) =>
      previous.map((item) =>
        item.counterName === oldName
          ? { ...item, counterName: newName }
          : item
      )
    )

    setStaffMembers((previous) =>
      previous.map((member) =>
        member.assignedCounter === oldName
          ? { ...member, assignedCounter: newName }
          : member
      )
    )
  }

  const handleCounterDeleted = (counterName) => {
    setStaffAssignments((previous) =>
      previous.filter((item) => item.counterName !== counterName)
    )

    setStaffMembers((previous) =>
      previous.map((member) =>
        member.assignedCounter === counterName
          ? { ...member, assignedCounter: '' }
          : member
      )
    )
  }

  // ==========================================
  // COUNTER DATABASE MANAGEMENT
  // ==========================================

  const handleSaveCounter = async (counterData, isEdit) => {
    try {
      const departmentObj = departments.find(
        (dept) => dept.name === counterData.department
      )

      if (!departmentObj) {
        throw new Error('Please select a valid department.')
      }

      const payload = {
        counterNumber: counterData.counterNumber.trim(),
        name: counterData.name.trim(),
        location: counterData.location || '',
        description: counterData.description || '',
        status: counterData.status || 'Active'
      }

      let savedCounter

      if (isEdit) {
        savedCounter = await updateCounter(
          counterData.id,
          payload,
          departmentObj.id
        )
      } else {
        savedCounter = await addCounter(
          payload,
          departmentObj.id
        )
      }

      const formattedCounter = {
        id: savedCounter.id,
        counterNumber: savedCounter.counterNumber,
        name: savedCounter.name,
        department: savedCounter.department?.name || departmentObj.name,
        departmentId: savedCounter.department?.id || departmentObj.id,
        location: savedCounter.location || '',
        description: savedCounter.description || '',
        status: savedCounter.status || 'Active'
      }

      setCounters((previous) =>
        isEdit
          ? previous.map((item) =>
              item.id === formattedCounter.id
                ? formattedCounter
                : item
            )
          : [...previous, formattedCounter]
      )

      if (isEdit) {
        const oldCounter = counters.find(
          (item) => item.id === formattedCounter.id
        )

        if (oldCounter && oldCounter.name !== formattedCounter.name) {
          handleCounterRenamed(oldCounter.name, formattedCounter.name)
        }
      }

      showToast({
        type: 'success',
        title: isEdit ? 'Counter Updated' : 'Counter Added',
        message: `${formattedCounter.name} saved successfully.`
      })

      return formattedCounter
    } catch (error) {
      console.error('Counter Save Error:', error)

      showToast({
        type: 'error',
        title: 'Counter Error',
        message: error.message || 'Unable to save counter.'
      })

      throw error
    }
  }

  const handleDeleteCounter = async (counter) => {
    try {
      await deleteCounter(counter.id)

      setCounters((previous) =>
        previous.filter((item) => item.id !== counter.id)
      )

      handleCounterDeleted(counter.name)

      showToast({
        type: 'success',
        title: 'Counter Deleted',
        message: `${counter.name} deleted successfully.`
      })
    } catch (error) {
      console.error('Counter Delete Error:', error)

      showToast({
        type: 'error',
        title: 'Delete Failed',
        message: error.message || 'Unable to delete counter.'
      })

      throw error
    }
  }

  // ==========================================
  // HOME PAGE
  // ==========================================

  if (pathname === '/') {
    const activeHomeDepts = departments.filter(dept => dept.status === 'Active')
    return (
      <div className="app page-transition">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <nav className="navbar" aria-label="Main navigation">
          <button
            type="button"
            className="brand-mark"
            aria-label="SmartQueue Home"
            onClick={() => navigate('/')}
          >
            <div className="brand-logo">
              <Landmark size={20} aria-hidden="true" />
            </div>

            <div className="brand-text">
              <h2>SmartQueue</h2>
              <span className="brand-subtitle">
                Citizen Service Platform
              </span>
            </div>
          </button>

          <button
            type="button"
            className="mobile-nav-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="home-nav-actions"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          <div id="home-nav-actions" className={`navbar-actions ${mobileMenuOpen ? 'open' : ''}`}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setMobileMenuOpen(false)
                navigate('/login')
              }}
            >
              <UserCheck size={15} />
              Citizen Login
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobileMenuOpen(false)
                navigate('/receptionist')
              }}
            >
              <Headset size={15} />
              Receptionist Login
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobileMenuOpen(false)
                navigate('/staff')
              }}
            >
              <UserCog size={15} />
              Staff Login
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobileMenuOpen(false)
                navigate('/admin')
              }}
            >
              <Shield size={15} />
              Admin Login
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setMobileMenuOpen(false)
                navigate('/counter-management')
              }}
            >
              <Monitor size={15} />
              Counter Management
            </button>
          </div>
        </nav>
                
<main id="main-content" tabIndex={-1} className="home-main">
  <section className="hero-section">
    <div className="hero-content">
      <div className="hero-badge">
        <span className="hero-badge-dot" />
        Digital Public Infrastructure • SmartQueue
      </div>

      <h1>Smart Government Queue Management System</h1>

      <p>
        Save time and avoid long queues.
        Book and manage your government service tokens online.
      </p>

      <div className="hero-buttons">
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => navigate('/login')}
        >
          Get Started
          <ArrowRight size={18} />
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-lg"
          onClick={() => navigate('/receptionist')}
        >
          Explore Demo Portals
        </button>
      </div>

      <div className="hero-highlights">
        <div className="hero-highlight-item">
          <CheckCircle2 size={16} />
          <span>Instant Digital Tokens</span>
        </div>
        <div className="hero-highlight-item">
          <Clock size={16} />
          <span>Transparent Queue Progress</span>
        </div>
        <div className="hero-highlight-item">
          <ShieldCheck size={16} />
          <span>Role-Based Desk Workflows</span>
        </div>
      </div>
    </div>

    <div className="hero-preview-card">
      <div className="preview-header">
        <span className="preview-label">Sample Queue Flow Preview</span>
        <StatusBadge status="In Progress" />
      </div>

      <div className="preview-ticket">
        <div className="preview-ticket-top">
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              Sample Token Ticket
            </div>
            <div className="preview-token-num">MS-248</div>
          </div>
          <div className="stat-card-icon">
            <Ticket size={20} />
          </div>
        </div>

        <div className="preview-meta-grid">
          <div className="preview-meta-box">
            <span>Department</span>
            <strong>MeeSeva</strong>
          </div>
          <div className="preview-meta-box">
            <span>Service</span>
            <strong>Income Certificate</strong>
          </div>
          <div className="preview-meta-box">
            <span>Assigned Counter</span>
            <strong>Counter 1</strong>
          </div>
          <div className="preview-meta-box">
            <span>Mode</span>
            <strong>Digital Queue</strong>
          </div>
        </div>
      </div>

      <QueueProgress status="In Progress" />
    </div>
  </section>

  <section className="metrics-strip">
    <div className="metric-card">
      <div className="metric-icon"><Building2 size={21} /></div>
      <div>
        <div className="metric-value">
          <AnimatedCounter value={departments.filter(d => d.status === 'Active').length} />
        </div>
        <div className="metric-label">Core Service Departments</div>
      </div>
    </div>

    <div className="metric-card">
      <div className="metric-icon"><Sparkles size={21} /></div>
      <div>
        <div className="metric-value">
          <AnimatedCounter
            value={departments
              .filter(d => d.status === 'Active')
              .reduce((sum, d) => sum + d.services.filter(s => s.status === 'Active').length, 0)}
          />
        </div>
        <div className="metric-label">Supported Citizen Services</div>
      </div>
    </div>

    <div className="metric-card">
      <div className="metric-icon"><UserCog size={21} /></div>
      <div>
        <div className="metric-value"><AnimatedCounter value={4} /></div>
        <div className="metric-label">Role-Specific Portals</div>
      </div>
    </div>

    <div className="metric-card">
      <div className="metric-icon"><CheckCircle2 size={21} /></div>
      <div>
        <div className="metric-value">
          <AnimatedCounter value={100} suffix="%" />
        </div>
        <div className="metric-label">Paperless Token Tracking</div>
      </div>
    </div>
  </section>

  <section className="services-section">
    <div className="section-header">
      <span className="section-eyebrow">Government Departments</span>
      <h2>Our Services</h2>
      <p>Streamlined token issuance and assisted desk guidance across citizen centres.</p>
    </div>

    {activeHomeDepts.length === 0 ? (
      <EmptyState
        icon={Building2}
        title="No Active Services Available"
        message="Active government departments and citizen services will appear here once configured by the administrator."
      />
    ) : (
      <div className="service-cards">
        {activeHomeDepts.map(dept => {
            const DeptIcon =
              dept.name === 'Aadhaar Services'
                ? Fingerprint
                : dept.name === 'Civil Supplies'
                  ? Wheat
                  : Building2

            const activeServices = (dept.services || []).filter(s => s.status === 'Active')

            return (
              <div className="service-card" key={dept.id}>
                <div className="service-card-icon">
                  <DeptIcon size={23} />
                </div>
                <h3>{dept.name}</h3>
                <p>{dept.description}</p>

                <div className="service-tags">
                  {activeServices.map(svc => (
                    <span className="service-tag" key={svc.id}>
                      {svc.name}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate('/login')}
                >
                  Book Token
                  <ArrowRight size={14} />
                </button>
              </div>
            )
          })}
      </div>
    )}
  </section>

  <section className="portals-section">
    <div className="portals-banner">
      <div className="portals-banner-text">
        <h3>Ready to manage service operations?</h3>
        <p>
          Switch directly to any portal to test citizen token booking,
          front-desk walk-ins, staff queue calls, or counter administration.
        </p>
      </div>

      <div className="portals-banner-actions">
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/login')}>
          Citizen Login
        </button>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/receptionist')}>
          Receptionist
        </button>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/staff')}>
          Staff
        </button>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin')}>
          Admin
        </button>
      </div>
    </div>
  </section>
</main>



        <footer className="home-footer">
          SmartQueue — Smart Government Queue Management System
        </footer>
      </div>
    )
  }

  // ==========================================
  // CITIZEN LOGIN
  // ==========================================

 
if (pathname === '/login') {
  return (
    <Login
      onBack={() => navigate('/')}
      onRegister={() => navigate('/register')}
      onLogin={(user) => {
        console.log('Logged-in user:', user);
        setCurrentUser(user);
        navigate('/citizen');
      }}
    />
  );
}


  // CITIZEN REGISTRATION
  if (pathname === '/register') {
    return (
      <Register
        onBack={() => navigate('/login')}
        onLogin={() => navigate('/login')}
      />
    )
  }

  // CITIZEN DASHBOARD & PROTECTED CITIZEN ROUTES
  if (
    (pathname === '/citizen' ||
      pathname === '/generate-token' ||
      pathname === '/track-token' ||
      pathname === '/history' ||
      pathname === '/notifications') &&
    !currentUser
  ) {
    return (
      <Login
        onBack={() => navigate('/')}
        onRegister={() => navigate('/register')}
        onLogin={(user) => {
          setCurrentUser(user)
          if (pathname === '/login') {
            navigate('/citizen')
          }
        }}
      />
    )
  }

  if (pathname === '/citizen') {
    return (
      <CitizenDashboard
        onLogout={handleCitizenLogout}
        onGenerateToken={() => navigate('/generate-token')}
        onTrackToken={() => navigate('/track-token')}
        onHistory={() => navigate('/history')}
        onNotifications={() => navigate('/notifications')}
        currentToken={currentToken}
        tokenHistory={tokenHistory}
        notifications={notifications}
        unreadNotificationCount={unreadNotificationCount}
        onHome={() => navigate('/')}
      />
    )
  }

  // ==========================================
  // GENERATE TOKEN
  // ==========================================

  if (pathname === '/generate-token') {
    return (
      <GenerateToken
        departments={departments}
        currentUser={currentUser}
        onBack={() => navigate('/citizen')}
        onLogout={handleCitizenLogout}
        onTrackToken={() => navigate('/track-token')}
        onHistory={() => navigate('/history')}
        onNotifications={() => navigate('/notifications')}
        onHome={() => navigate('/')}
        tokenCount={tokenHistory.length}
        notificationCount={unreadNotificationCount}
        onTokenGenerated={(token) => {
          setCurrentToken(token)

          setTokenHistory((previousTokens) => [
            ...previousTokens,
            token
          ])

          setCitizenArchiveTokens((previousTokens) => [
            ...previousTokens,
            token
          ])

          if (currentUser?.id) {
            loadCitizenNotifications(currentUser.id, { silent: true })
          }
        }}
      />
    )
  }

  // TRACK TOKEN
  if (pathname === '/track-token') {
    return (
      <TrackToken
        token={currentToken}
        onBack={() => navigate('/citizen')}
        onLogout={handleCitizenLogout}
        onGenerateToken={() => navigate('/generate-token')}
        onHistory={() => navigate('/history')}
        onNotifications={() => navigate('/notifications')}
        onHome={() => navigate('/')}
        tokenCount={tokenHistory.length}
        notificationCount={unreadNotificationCount}
      />
    )
  }

  // TOKEN HISTORY
  if (pathname === '/history') {
    return (
      <TokenHistory
        tokens={tokenHistory}
        currentUser={currentUser}
        onBack={() => navigate('/citizen')}
        onLogout={handleCitizenLogout}
        onGenerateToken={() => navigate('/generate-token')}
        onTrackToken={() => navigate('/track-token')}
        onNotifications={() => navigate('/notifications')}
        onHome={() => navigate('/')}
        notificationCount={unreadNotificationCount}
      />
    )
  }

  // NOTIFICATIONS
  if (pathname === '/notifications') {
    return (
      <Notifications
        notifications={notifications}
        unreadCount={unreadNotificationCount}
        currentUser={currentUser}
        loading={notificationsLoading}
        onRefresh={() => loadCitizenNotifications(currentUser?.id)}
        onMarkAsRead={handleMarkNotificationRead}
        onMarkAllAsRead={handleMarkAllNotificationsRead}
        onBack={() => navigate('/citizen')}
        onLogout={handleCitizenLogout}
        onGenerateToken={() => navigate('/generate-token')}
        onTrackToken={() => navigate('/track-token')}
        onHistory={() => navigate('/history')}
        onHome={() => navigate('/')}
        tokenCount={tokenHistory.length}
      />
    )
  }

  // ==========================================
  // RECEPTIONIST DASHBOARD
  // ==========================================

  if (
    (pathname === '/receptionist' ||
      pathname === '/walk-in-token' ||
      pathname === '/walk-in-queue' ||
      pathname === '/citizen-assistance') &&
    !currentReceptionist
  ) {
    return (
      <ReceptionistLogin
        onBack={() => navigate('/')}
        onLogin={(receptionistProfile) => {
          setCurrentReceptionist(receptionistProfile)
          if (pathname !== '/receptionist') {
            navigate('/receptionist')
          }
        }}
      />
    )
  }

  if (pathname === '/receptionist') {
    return (
      <ReceptionistDashboard
        receptionist={currentReceptionist}
        refreshKey={receptionistRefreshKey}
        onLogout={handleReceptionistLogout}
        onGenerateWalkInToken={() => navigate('/walk-in-token')}
        onViewQueue={() => navigate('/walk-in-queue')}
        onCitizenAssistance={() => navigate('/citizen-assistance')}
        onHome={() => navigate('/')}
      />
    )
  }

  // WALK-IN TOKEN
  if (pathname === '/walk-in-token') {
    return (
      <WalkInToken
        receptionist={currentReceptionist}
        departments={departments}
        onBack={() => navigate('/receptionist')}
        onLogout={handleReceptionistLogout}
        onViewQueue={() => navigate('/walk-in-queue')}
        onCitizenAssistance={() => navigate('/citizen-assistance')}
        onHome={() => navigate('/')}
        queueCount={walkInTokens.length}
        onTokenGenerated={(token) => {
          setWalkInTokens((previousTokens) => [
            ...previousTokens,
            {
              ...token,
              number: token.tokenNumber,
              name: token.citizenName,
              mobile: token.citizenMobile,
              department: token.departmentName,
              service: token.serviceName,
              type: token.tokenType
            }
          ])
          setReceptionistRefreshKey((prev) => prev + 1)
        }}
      />
    )
  }

  // WALK-IN QUEUE
  if (pathname === '/walk-in-queue') {
    return (
      <WalkInQueue
        receptionist={currentReceptionist}
        refreshKey={receptionistRefreshKey}
        onBack={() => navigate('/receptionist')}
        onLogout={handleReceptionistLogout}
        onGenerateWalkInToken={() => navigate('/walk-in-token')}
        onCitizenAssistance={() => navigate('/citizen-assistance')}
        onHome={() => navigate('/')}
      />
    )
  }

  // CITIZEN ASSISTANCE
  if (pathname === '/citizen-assistance') {
    return (
      <CitizenAssistance
        receptionist={currentReceptionist}
        departments={departments}
        onBack={() => navigate('/receptionist')}
        onLogout={handleReceptionistLogout}
        onGenerateWalkInToken={() => navigate('/walk-in-token')}
        onViewQueue={() => navigate('/walk-in-queue')}
        onHome={() => navigate('/')}
        queueCount={walkInTokens.length}
        onTokenGenerated={(token) => {
          setWalkInTokens((previousTokens) => [
            ...previousTokens,
            {
              ...token,
              number: token.tokenNumber,
              name: token.citizenName,
              mobile: token.citizenMobile,
              department: token.departmentName,
              service: token.serviceName,
              type: token.tokenType
            }
          ])
          setReceptionistRefreshKey((prev) => prev + 1)
        }}
      />
    )
  }
  // ==========================================
  // STAFF DASHBOARD
  // ==========================================

  if (
    (pathname === '/staff' || pathname === '/staff-queue') &&
    !currentStaff
  ) {
    return (
      <StaffLogin
        onBack={() => navigate('/')}
        onLogin={(staffProfile) => {
          setCurrentStaff(staffProfile)
          if (pathname !== '/staff') {
            navigate('/staff')
          }
        }}
      />
    )
  }

  if (pathname === '/staff') {
    return (
      <StaffDashboard
        activeStaff={currentStaff}
        onLogout={handleStaffLogout}
        onViewQueue={() => navigate('/staff-queue')}
        onHome={() => navigate('/')}
      />
    )
  }

  // STAFF QUEUE
  if (pathname === '/staff-queue') {
    return (
      <StaffQueue
        activeStaff={currentStaff}
        onBack={() => navigate('/staff')}
        onLogout={handleStaffLogout}
        onHome={() => navigate('/')}
      />
    )
  }

  // ==========================================
  // ADMIN DASHBOARD (PROTECTED)
  // ==========================================

  if (
    (pathname === '/admin' ||
      pathname === '/staff-management' ||
      pathname === '/department-management' ||
      pathname === '/queue-reports' ||
      pathname === '/counter-management') &&
    !currentAdmin
  ) {
    return (
      <AdminLogin
        onBack={() => navigate('/')}
        onLogin={(adminProfile) => {
          setCurrentAdmin(adminProfile)
          if (
            pathname !== '/admin' &&
            pathname !== '/staff-management' &&
            pathname !== '/department-management' &&
            pathname !== '/queue-reports' &&
            pathname !== '/counter-management'
          ) {
            navigate('/admin')
          }
        }}
      />
    )
  }

  if (pathname === '/admin') {
    return (
      <AdminDashboard
        onLogout={handleAdminLogout}
        onManageCounters={() => navigate('/counter-management')}
        onManageStaff={() => navigate('/staff-management')}
        onManageDepartments={() => navigate('/department-management')}
        onViewReports={() => navigate('/queue-reports')}
        counters={counters}
        staffMembers={staffMembers}
        staffAssignments={staffAssignments}
        departments={departments}
        allTokens={allTokens}
        onHome={() => navigate('/')}
      />
    )
  }

  // STAFF MANAGEMENT
  if (pathname === '/staff-management') {
    return (
      <StaffManagement
        staffMembers={staffMembers}
        counters={counters}
        departments={departments}
        onSaveStaff={handleSaveStaff}
        onDeleteStaff={handleDeleteStaff}
        onToggleStaffStatus={handleToggleStaffStatus}
        onAssignCounter={handleAssignCounterToStaff}
        onRemoveCounterAssignment={handleRemoveCounterAssignment}
        onBack={() => navigate('/admin')}
        onManageCounters={() => navigate('/counter-management')}
        onManageDepartments={() => navigate('/department-management')}
        onViewReports={() => navigate('/queue-reports')}
        onLogout={handleAdminLogout}
        onHome={() => navigate('/')}
      />
    )
  }

  // DEPARTMENT MANAGEMENT
  if (pathname === '/department-management') {
    return (
      <DepartmentManagement
        departments={departments}
        counters={counters}
        staffMembers={staffMembers}
        allTokens={allTokens}
        onSaveDepartment={handleSaveDepartment}
        onDeleteDepartment={handleDeleteDepartment}
        onToggleDepartmentStatus={handleToggleDepartmentStatus}
        onSaveService={handleSaveService}
        onDeleteService={handleDeleteService}
        onToggleServiceStatus={handleToggleServiceStatus}
        onBack={() => navigate('/admin')}
        onManageCounters={() => navigate('/counter-management')}
        onManageStaff={() => navigate('/staff-management')}
        onViewReports={() => navigate('/queue-reports')}
        onLogout={handleAdminLogout}
        onHome={() => navigate('/')}
      />
    )
  }

  // QUEUE REPORTS
  if (pathname === '/queue-reports') {
    return (
      <QueueReports
        tokens={allTokens}
        departments={departments}
        counters={counters}
        staffMembers={staffMembers}
        onBack={() => navigate('/admin')}
        onManageCounters={() => navigate('/counter-management')}
        onManageStaff={() => navigate('/staff-management')}
        onManageDepartments={() => navigate('/department-management')}
        onLogout={handleAdminLogout}
        onHome={() => navigate('/')}
      />
    )
  }

  // ==========================================
  // COUNTER MANAGEMENT
  // ==========================================

  if (pathname === '/counter-management') {
    return (
      <CounterManagement
      // Database operations

        counters={counters}
        departments={departments}
        staffMembers={staffMembers}
        staffAssignments={staffAssignments}
        staffCount={staffMembers.length}

        // Database operations
        onSaveCounter={handleSaveCounter}
        onDeleteCounter={handleDeleteCounter}
        onAssignStaffToCounter={handleAssignCounterToStaff}
        onRemoveStaffAssignment={handleRemoveCounterAssignment}

        // Navigation
        onManageStaff={() => navigate('/staff-management')}
        onManageDepartments={() => navigate('/department-management')}
        onViewReports={() => navigate('/queue-reports')}

        onBack={() => navigate('/admin')}
        onLogout={handleAdminLogout}
        onHome={() => navigate('/')}
      />
    )
  }

  // ==========================================
  // UNKNOWN URL
  // ==========================================

  return (
    <div className="not-found-page page-transition">
      <div className="not-found-card">
        <h1>404</h1>
        <h2>Page Not Found</h2>
        <p>
          The page you are looking for does not exist or has been moved.
        </p>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/')}
        >
          Go to Home
        </button>
      </div>
    </div>
  )
}

export default App