const API_BASE_URL = "http://localhost:8080/api";

// ===============================
// JWT SESSION MANAGEMENT (PER PORTAL ROLE)
// ===============================

const SESSION_PREFIX = "smartqueue_auth_";
const unauthorizedListeners = new Set();

export const onAuthUnauthorized = (listener) => {
    unauthorizedListeners.add(listener);
    return () => unauthorizedListeners.delete(listener);
};

export const setPortalSession = (role, sessionData) => {
    const key = `${SESSION_PREFIX}${String(role || "").toUpperCase()}`;
    if (!sessionData || !sessionData.token) {
        sessionStorage.removeItem(key);
        return;
    }
    sessionStorage.setItem(key, JSON.stringify(sessionData));
};

export const getPortalSession = (role) => {
    const key = `${SESSION_PREFIX}${String(role || "").toUpperCase()}`;
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        sessionStorage.removeItem(key);
        return null;
    }
};

export const getAuthToken = (role) => {
    const session = getPortalSession(role);
    return session?.token || null;
};

export const clearPortalSession = (role) => {
    const key = `${SESSION_PREFIX}${String(role || "").toUpperCase()}`;
    sessionStorage.removeItem(key);
};

const notifyUnauthorized = (role, message) => {
    clearPortalSession(role);
    unauthorizedListeners.forEach((fn) => {
        try {
            fn(role, message);
        } catch {
            // ignore listener failure
        }
    });
};

const parseApiResponse = async (response, fallbackMessage, portalRole = null) => {
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await response.json()
        : { message: await response.text() };

    if (response.status === 401 && portalRole) {
        const msg = data.message || "Your session has expired. Please log in again.";
        notifyUnauthorized(portalRole, msg);
        throw new Error(msg);
    }

    if (!response.ok) {
        throw new Error(data.message || fallbackMessage);
    }
    return data;
};

const authorizedFetch = async (url, options = {}, portalRole, fallbackMessage) => {
    const token = getAuthToken(portalRole);
    const headers = {
        ...(options.headers || {})
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    return parseApiResponse(response, fallbackMessage, portalRole);
};

// ===============================
// DEPARTMENT API
// ===============================

export const getDepartments = async () => {
    const response = await fetch(`${API_BASE_URL}/departments`);
    return parseApiResponse(response, "Failed to fetch departments");
};

export const addDepartment = async (department) => {
    return authorizedFetch(
        `${API_BASE_URL}/departments`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(department)
        },
        "ADMIN",
        "Failed to add department"
    );
};

export const updateDepartment = async (id, department) => {
    return authorizedFetch(
        `${API_BASE_URL}/departments/${id}`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(department)
        },
        "ADMIN",
        "Failed to update department"
    );
};

export const deleteDepartment = async (id) => {
    await authorizedFetch(
        `${API_BASE_URL}/departments/${id}`,
        { method: "DELETE" },
        "ADMIN",
        "Failed to delete department"
    );
    return true;
};

// ===============================
// SERVICE API
// ===============================

export const getAllServices = async () => {
    const response = await fetch(`${API_BASE_URL}/services`);
    return parseApiResponse(response, "Failed to fetch services");
};

export const getServicesByDepartment = async (departmentId) => {
    const response = await fetch(
        `${API_BASE_URL}/services/department/${departmentId}`
    );
    return parseApiResponse(response, "Failed to fetch department services");
};

export const addService = async (service, departmentId) => {
    return authorizedFetch(
        `${API_BASE_URL}/services?departmentId=${departmentId}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(service)
        },
        "ADMIN",
        "Failed to add service"
    );
};

export const updateService = async (id, service, departmentId) => {
    return authorizedFetch(
        `${API_BASE_URL}/services/${id}?departmentId=${departmentId}`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(service)
        },
        "ADMIN",
        "Failed to update service"
    );
};

export const deleteService = async (id) => {
    await authorizedFetch(
        `${API_BASE_URL}/services/${id}`,
        { method: "DELETE" },
        "ADMIN",
        "Failed to delete service"
    );
    return true;
};

// ===============================
// COUNTER API
// ===============================

export const getCounters = async (portalRole = "ADMIN") => {
    return authorizedFetch(
        `${API_BASE_URL}/counters`,
        { method: "GET" },
        portalRole,
        "Failed to fetch counters"
    );
};

export const getCountersByDepartment = async (departmentId, portalRole = "ADMIN") => {
    return authorizedFetch(
        `${API_BASE_URL}/counters/department/${departmentId}`,
        { method: "GET" },
        portalRole,
        "Failed to fetch department counters"
    );
};

export const addCounter = async (counter, departmentId) => {
    return authorizedFetch(
        `${API_BASE_URL}/counters?departmentId=${departmentId}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(counter)
        },
        "ADMIN",
        "Failed to add counter"
    );
};

export const updateCounter = async (id, counter, departmentId) => {
    return authorizedFetch(
        `${API_BASE_URL}/counters/${id}?departmentId=${departmentId}`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(counter)
        },
        "ADMIN",
        "Failed to update counter"
    );
};

export const deleteCounter = async (id) => {
    await authorizedFetch(
        `${API_BASE_URL}/counters/${id}`,
        { method: "DELETE" },
        "ADMIN",
        "Failed to delete counter"
    );
    return true;
};

// ================= STAFF MANAGEMENT APIs (ADMIN ONLY) =================

export const getAllStaff = async () => {
    return authorizedFetch(
        `${API_BASE_URL}/staff`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch staff"
    );
};

export const getStaffById = async (id) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/${id}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch staff details"
    );
};

export const addStaff = async (staff, departmentId, counterId = null) => {
    const params = new URLSearchParams({ departmentId });
    if (counterId != null) params.append("counterId", counterId);

    return authorizedFetch(
        `${API_BASE_URL}/staff?${params}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(staff)
        },
        "ADMIN",
        "Failed to add staff"
    );
};

export const updateStaff = async (id, staff, departmentId, counterId = null) => {
    const params = new URLSearchParams({ departmentId });
    if (counterId != null) params.append("counterId", counterId);

    return authorizedFetch(
        `${API_BASE_URL}/staff/${id}?${params}`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(staff)
        },
        "ADMIN",
        "Failed to update staff"
    );
};

export const deleteStaff = async (id) => {
    await authorizedFetch(
        `${API_BASE_URL}/staff/${id}`,
        { method: "DELETE" },
        "ADMIN",
        "Failed to delete staff"
    );
    return true;
};

export const updateStaffStatus = async (id, status) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/${id}/status?status=${encodeURIComponent(status)}`,
        { method: "PATCH" },
        "ADMIN",
        "Failed to update staff status"
    );
};

export const assignStaffCounter = async (staffId, counterId) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/${staffId}/assign-counter/${counterId}`,
        { method: "PATCH" },
        "ADMIN",
        "Failed to assign counter"
    );
};

export const removeStaffCounter = async (staffId) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/${staffId}/remove-counter`,
        { method: "PATCH" },
        "ADMIN",
        "Failed to remove counter assignment"
    );
};

// ================= AUTHENTICATION APIs =================

// Citizen Registration (uses clean DTO password field, never passwordHash)
export const registerUser = async (userData) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            fullName: userData.fullName,
            email: userData.email,
            mobile: userData.mobile,
            password: userData.password
        })
    });
    return parseApiResponse(response, "Registration failed");
};

// Citizen Login
export const loginUser = async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login?role=CITIZEN`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });
    const data = await parseApiResponse(response, "Login failed");
    setPortalSession("CITIZEN", { token: data.token, user: data });
    return data;
};

// Staff Login
export const loginStaff = async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login?role=STAFF`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });
    const data = await parseApiResponse(response, "Staff login failed");
    setPortalSession("STAFF", { token: data.token, user: data });
    return data;
};

// Admin Login
export const loginAdmin = async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login?role=ADMIN`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });
    const data = await parseApiResponse(response, "Admin login failed");
    setPortalSession("ADMIN", { token: data.token, user: data });
    return data;
};

// Check whether initial Admin account has been configured in MySQL -> removed: startup bootstrap handles first-admin creation cleanly

// First-time password activation for Staff/Receptionist records without a login yet
export const activateStaffAccount = async ({ email, employeeId, password }) => {
    const response = await fetch(`${API_BASE_URL}/auth/staff/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, employeeId, password })
    });
    return parseApiResponse(response, "Account activation failed");
};

export const refreshAuthProfile = async (portalRole) => {
    return authorizedFetch(
        `${API_BASE_URL}/auth/me`,
        { method: "GET" },
        portalRole,
        "Failed to refresh profile"
    );
};

// ===============================
// TOKEN & HISTORY APIs (CITIZEN PROTECTED)
// ===============================

export const createToken = async (citizenId, departmentId, serviceId) => {
    return authorizedFetch(
        `${API_BASE_URL}/tokens?citizenId=${citizenId}&departmentId=${departmentId}&serviceId=${serviceId}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        },
        "CITIZEN",
        "Failed to generate token"
    );
};

export const getTokenHistory = async (citizenId) => {
    return authorizedFetch(
        `${API_BASE_URL}/tokens/citizen/${citizenId}`,
        { method: "GET" },
        "CITIZEN",
        "Failed to fetch token history"
    );
};

export const trackToken = async (tokenNumber, portalRole = "CITIZEN") => {
    try {
        return await authorizedFetch(
            `${API_BASE_URL}/tokens/track/${encodeURIComponent(tokenNumber.trim())}`,
            { method: "GET" },
            portalRole,
            "Failed to track token"
        );
    } catch (err) {
        if (String(err.message).toLowerCase().includes("not found")) {
            throw new Error("Token not found. Please check the token number.", { cause: err });
        }
        throw err;
    }
};

// ===============================
// STAFF QUEUE MANAGEMENT APIs (STAFF PROTECTED)
// ===============================

export const getCounterQueue = async (counterId) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/counter/${counterId}`,
        { method: "GET" },
        "STAFF",
        "Failed to fetch counter queue"
    );
};

export const getCounterCurrentToken = async (counterId) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/counter/${counterId}/current`,
        { method: "GET" },
        "STAFF",
        "Failed to fetch current token"
    );
};

export const callNextQueueToken = async (counterId) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/counter/${counterId}/call-next`,
        { method: "POST" },
        "STAFF",
        "Failed to call next token"
    );
};

export const callSpecificQueueToken = async (tokenId, counterId) => {
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/tokens/${tokenId}/call?counterId=${counterId}`,
        { method: "POST" },
        "STAFF",
        "Failed to call token"
    );
};

export const startQueueTokenService = async (tokenId, counterId) => {
    const query = counterId != null ? `?counterId=${counterId}` : "";
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/tokens/${tokenId}/start${query}`,
        { method: "PATCH" },
        "STAFF",
        "Failed to start service"
    );
};

export const completeQueueTokenService = async (tokenId, counterId) => {
    const query = counterId != null ? `?counterId=${counterId}` : "";
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/tokens/${tokenId}/complete${query}`,
        { method: "PATCH" },
        "STAFF",
        "Failed to complete service"
    );
};

export const skipQueueToken = async (tokenId, counterId) => {
    const query = counterId != null ? `?counterId=${counterId}` : "";
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/tokens/${tokenId}/skip${query}`,
        { method: "PATCH" },
        "STAFF",
        "Failed to skip token"
    );
};

export const recallQueueToken = async (tokenId, counterId) => {
    const query = counterId != null ? `?counterId=${counterId}` : "";
    return authorizedFetch(
        `${API_BASE_URL}/staff/queue/tokens/${tokenId}/recall${query}`,
        { method: "PATCH" },
        "STAFF",
        "Failed to recall token"
    );
};

// ===============================
// RECEPTIONIST MODULE APIs (RECEPTIONIST PROTECTED)
// ===============================

export const loginReceptionist = async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/receptionist/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });
    const data = await parseApiResponse(response, "Receptionist login failed");
    setPortalSession("RECEPTIONIST", { token: data.token, user: data.receptionist });
    return data;
};

export const searchRegisteredCitizens = async (query) => {
    return authorizedFetch(
        `${API_BASE_URL}/receptionist/citizens/search?query=${encodeURIComponent(query)}`,
        { method: "GET" },
        "RECEPTIONIST",
        "Failed to search registered citizens"
    );
};

export const createWalkInToken = async (payload) => {
    return authorizedFetch(
        `${API_BASE_URL}/receptionist/walk-in-tokens`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        },
        "RECEPTIONIST",
        "Failed to generate walk-in token"
    );
};

export const getReceptionistCounterQueue = async (counterId) => {
    return authorizedFetch(
        `${API_BASE_URL}/receptionist/queue/counter/${counterId}`,
        { method: "GET" },
        "RECEPTIONIST",
        "Failed to fetch receptionist counter queue"
    );
};

// ===============================
// NOTIFICATION MODULE APIs (CITIZEN PROTECTED)
// ===============================

export const getCitizenNotifications = async (citizenId, unreadOnly = false) => {
    const query = unreadOnly ? "?unreadOnly=true" : "";
    return authorizedFetch(
        `${API_BASE_URL}/notifications/citizen/${citizenId}${query}`,
        { method: "GET" },
        "CITIZEN",
        "Failed to fetch notifications"
    );
};

export const getCitizenUnreadNotificationCount = async (citizenId) => {
    return authorizedFetch(
        `${API_BASE_URL}/notifications/citizen/${citizenId}/unread-count`,
        { method: "GET" },
        "CITIZEN",
        "Failed to fetch unread notification count"
    );
};

export const markNotificationAsRead = async (notificationId, citizenId = null) => {
    const query = citizenId != null ? `?citizenId=${citizenId}` : "";
    return authorizedFetch(
        `${API_BASE_URL}/notifications/${notificationId}/read${query}`,
        { method: "PATCH" },
        "CITIZEN",
        "Failed to mark notification as read"
    );
};

export const markAllNotificationsAsRead = async (citizenId) => {
    return authorizedFetch(
        `${API_BASE_URL}/notifications/citizen/${citizenId}/read-all`,
        { method: "PATCH" },
        "CITIZEN",
        "Failed to mark all notifications as read"
    );
};

// ===============================
// ADMIN DASHBOARD & REPORTS APIs (ADMIN PROTECTED)
// ===============================

const buildAdminFilterQuery = (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.departmentId != null && filters.departmentId !== "" && filters.departmentId !== "All") {
        params.append("departmentId", filters.departmentId);
    }
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);
    if (filters.status && filters.status !== "All") params.append("status", filters.status);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
};

export const getAdminDashboardSummary = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/dashboard/summary${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch admin dashboard summary"
    );
};

export const getAdminReports = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch admin reports"
    );
};

export const getAdminDailyReport = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports/daily${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch daily token report"
    );
};

export const getAdminMonthlyReport = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports/monthly${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch monthly token report"
    );
};

export const getAdminDepartmentStats = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports/departments${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch department statistics"
    );
};

export const getAdminServiceStats = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports/services${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch service statistics"
    );
};

export const getAdminCounterPerformance = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports/counters${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch counter performance"
    );
};

export const getAdminStaffStats = async (filters = {}) => {
    return authorizedFetch(
        `${API_BASE_URL}/admin/reports/staff${buildAdminFilterQuery(filters)}`,
        { method: "GET" },
        "ADMIN",
        "Failed to fetch staff statistics"
    );
};
