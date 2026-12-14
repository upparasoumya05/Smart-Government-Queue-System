import { useEffect, useRef, useState } from 'react'
import { Bell, Home, Landmark, LogOut, Menu, X } from 'lucide-react'

function PortalLayout({
  brandTitle = 'SmartQueue',
  roleLabel = 'Portal',
  roleIcon,
  pageTitle,
  breadcrumb = 'SmartQueue',
  navItems = [],
  onLogout,
  logoutLabel = 'Logout',
  onHome,
  unreadNotificationCount = 0,
  onNotificationsClick,
  children
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const menuBtnRef = useRef(null)
  const closeBtnRef = useRef(null)
  const wasOpenRef = useRef(false)
  const RoleIcon = roleIcon

  useEffect(() => {
    if (sidebarOpen) {
      wasOpenRef.current = true
      closeBtnRef.current?.focus()
      const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
          setSidebarOpen(false)
        }
      }
      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false
      menuBtnRef.current?.focus()
    }
  }, [sidebarOpen])

  return (
    <div className="portal-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        aria-hidden="true"
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        id="portal-sidebar"
        className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}
        aria-label={`${roleLabel} sidebar`}
      >
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-mark"
            aria-label={`${brandTitle} Public Home`}
            onClick={() => {
              setSidebarOpen(false)
              if (onHome) onHome()
            }}
          >
            <div className="brand-logo">
              <Landmark size={20} aria-hidden="true" />
            </div>
            <div className="brand-text">
              <h2>{brandTitle}</h2>
              <span className="brand-subtitle">GovTech Queue</span>
            </div>
          </button>

          <button
            ref={closeBtnRef}
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar-role-pill">
          {RoleIcon && <RoleIcon size={15} />}
          <span>{roleLabel}</span>
        </div>

        <nav className="sidebar-nav" aria-label={`${roleLabel} navigation`}>
          {navItems.map((item) => {
            const ItemIcon = item.icon
            return (
              <button
                key={item.label}
                type="button"
                className={`sidebar-nav-item ${item.active ? 'active' : ''}`}
                aria-current={item.active ? 'page' : undefined}
                onClick={() => {
                  setSidebarOpen(false)
                  item.onClick()
                }}
              >
                <span className="sidebar-nav-item-left">
                  {ItemIcon && <ItemIcon size={17} />}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== null && (
                  <span className="sidebar-badge">{item.badge}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          {onHome && (
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-full"
              onClick={() => {
                setSidebarOpen(false)
                onHome()
              }}
            >
              <Home size={15} />
              Public Home
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              className="btn btn-danger btn-sm btn-full"
              onClick={() => {
                setSidebarOpen(false)
                onLogout()
              }}
            >
              <LogOut size={15} />
              {logoutLabel}
            </button>
          )}
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <div className="topbar-left">
            <button
              ref={menuBtnRef}
              type="button"
              className="topbar-menu-btn"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="portal-sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={19} aria-hidden="true" />
            </button>
            <div className="topbar-title-group">
              <div className="topbar-breadcrumb">{breadcrumb}</div>
              <div className="topbar-title">{pageTitle}</div>
            </div>
          </div>

          <div className="topbar-right">
            {onNotificationsClick && (
              <button
                type="button"
                className="topbar-notification-btn"
                aria-label={`Notifications (${unreadNotificationCount} unread)`}
                title="View Notifications"
                onClick={onNotificationsClick}
              >
                <Bell size={17} />
                {unreadNotificationCount > 0 && (
                  <span className="topbar-notification-badge">
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </span>
                )}
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onLogout}
              >
                <LogOut size={15} />
                <span className="btn-label-hide-sm">{logoutLabel}</span>
              </button>
            )}
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="portal-content page-transition">
          {children}
        </main>
      </div>
    </div>
  )
}

export default PortalLayout
