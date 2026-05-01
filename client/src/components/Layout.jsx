import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, FolderKanban, CheckSquare, LogOut, ChevronDown, User } from 'lucide-react'
import toast from 'react-hot-toast'

const navItems = [
  { to: '/dashboard', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
  { to: '/projects', icon: <FolderKanban size={16} />, label: 'Projects' },
  { to: '/tasks', icon: <CheckSquare size={16} />, label: 'My Tasks' },
]

function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [dropOpen, setDropOpen] = useState(false)

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
  }

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">✦</div>
          <span className="sidebar-logo-text">Flow<span>Desk</span></span>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-section-label">Navigation</p>
          <ul className="sidebar-nav">
            {navItems.map(item => (
              <li key={item.to} className={`sidebar-nav-item ${location.pathname.startsWith(item.to) ? 'active' : ''}`}>
                <NavLink to={item.to}>
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-footer">
          <div className="dropdown">
            <div className="sidebar-user" onClick={() => setDropOpen(p => !p)}>
              <div className="avatar avatar-sm">{getInitials(user?.name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="sidebar-user-name truncate">{user?.name}</div>
                <div className="sidebar-user-role">{user?.role}</div>
              </div>
              <ChevronDown size={14} style={{ color: 'var(--gray-400)', flexShrink: 0 }} />
            </div>
            {dropOpen && (
              <div className="dropdown-menu" style={{ bottom: 'calc(100% + 6px)', top: 'auto' }}>
                <div className="dropdown-item" style={{ cursor: 'default', opacity: 0.7 }}>
                  <User size={14} /> {user?.email}
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-item danger" onClick={handleLogout}>
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <Outlet />
      </div>
    </div>
  )
}
