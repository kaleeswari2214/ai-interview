import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { isDemoModeActive } from '../services/demoStore';

export default function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: 'bi-grid-1x2' },
    { to: '/interviews/new', label: 'Start Interview', icon: 'bi-plus-circle' },
    { to: '/history', label: 'Interview History', icon: 'bi-clock-history' },
    { to: '/question-bank', label: 'Question Bank', icon: 'bi-journal-bookmark' },
    { to: '/coding-lab', label: 'Coding Lab', icon: 'bi-code-square' },
    { to: '/profile', label: 'Profile & Security', icon: 'bi-person-gear' },
  ];

  const closeSidebar = () => setSidebarOpen(false);

  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="iq-shell">
      {sidebarOpen && <div className="iq-sidebar-backdrop d-lg-none" onClick={closeSidebar} />}

      <aside className={`iq-sidebar ${sidebarOpen ? 'show' : ''}`}>
        <div className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom" style={{ height: 64 }}>
          <Link to="/dashboard" className="text-decoration-none d-flex align-items-center gap-2" onClick={closeSidebar}>
            <span className="iq-brand-icon">
              <i className="bi bi-mic-fill" />
            </span>
            <div className="lh-sm">
              <div className="fw-bold text-body">IntervIQ AI</div>
              <div className="iq-muted" style={{ fontSize: '0.72rem' }}>
                Mock Interview Studio
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="btn btn-sm btn-link text-body d-lg-none p-1"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="flex-grow-1 p-3 d-flex flex-column gap-1 overflow-auto">
          <div className="small text-uppercase iq-muted fw-semibold px-2 mb-1" style={{ fontSize: '0.7rem' }}>
            Workspace
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `iq-nav-link ${isActive ? 'active' : ''}`}
              onClick={closeSidebar}
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <div
                className="small text-uppercase iq-muted fw-semibold px-2 mt-4 mb-1"
                style={{ fontSize: '0.7rem' }}
              >
                Administration
              </div>
              <NavLink
                to="/admin"
                className={({ isActive }) => `iq-nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
              >
                <i className="bi bi-shield-check" />
                <span>Admin Panel</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="p-3 border-top">
          <div className="iq-surface-subtle p-2 d-flex align-items-center gap-2 mb-2">
            <div
              className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-semibold small flex-shrink-0"
              style={{ width: 36, height: 36 }}
            >
              {initials}
            </div>
            <div className="min-w-0 flex-grow-1 lh-sm">
              <div className="small fw-semibold text-truncate">{user?.full_name}</div>
              <div className="iq-muted text-truncate" style={{ fontSize: '0.74rem' }}>
                {user?.role === 'admin' ? 'Administrator' : 'Candidate'}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right" />
            Logout
          </button>
        </div>
      </aside>

      <div className="iq-main">
        <header className="iq-navbar px-3 px-lg-4 d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <i className="bi bi-list fs-5 lh-1" />
            </button>
            <span className="small iq-muted d-none d-sm-inline">
              AI-powered interview practice &amp; analytics
            </span>
            {isDemoModeActive() && (
              <span
                className="badge iq-badge-warning rounded-pill px-2 py-1 fw-semibold"
                title="Cloud MySQL is not connected on this deployment; data is saved locally in this browser."
              >
                <i className="bi bi-info-circle me-1" />
                Browser Preview Mode
              </span>
            )}
          </div>

          <div className="d-flex align-items-center gap-2">
            <Link to="/interviews/new" className="btn btn-primary btn-sm d-none d-sm-inline-flex align-items-center gap-1 px-3">
              <i className="bi bi-plus-lg" />
              New Interview
            </Link>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
              style={{ width: 34, height: 34 }}
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} mode`}
              aria-label="Toggle theme"
            >
              <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun'}`} />
            </button>
          </div>
        </header>

        <main className="iq-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
