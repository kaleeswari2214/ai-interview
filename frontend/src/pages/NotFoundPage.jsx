import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-4 text-center">
      <div className="iq-card p-5" style={{ maxWidth: 460 }}>
        <div className="display-3 fw-bold text-primary mb-2">404</div>
        <h4 className="fw-bold mb-2">Page not found</h4>
        <p className="iq-muted small mb-4">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Link to="/dashboard" className="btn btn-primary px-4">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
