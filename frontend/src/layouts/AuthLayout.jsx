import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export default function AuthLayout({ title, subtitle, children }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="iq-auth-wrapper position-relative">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm position-absolute top-0 end-0 m-3 rounded-pill px-3"
        onClick={toggleTheme}
        title="Toggle color theme"
      >
        <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun'} me-1`} />
        {theme === 'light' ? 'Dark' : 'Light'}
      </button>

      <div className="iq-auth-card iq-fade-in">
        <div className="text-center mb-4">
          <Link to="/" className="text-decoration-none d-inline-flex align-items-center gap-2 mb-3">
            <span className="iq-brand-icon">
              <i className="bi bi-mic-fill" />
            </span>
            <span className="fs-4 fw-bold text-body">IntervIQ AI</span>
          </Link>
          <h4 className="fw-bold mb-1">{title}</h4>
          {subtitle && <p className="iq-muted small mb-0">{subtitle}</p>}
        </div>

        <div className="iq-card p-4 shadow-sm">{children}</div>
      </div>
    </div>
  );
}
