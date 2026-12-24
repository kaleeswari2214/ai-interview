import React from 'react';

export default function LoadingSpinner({ text = 'Loading...', fullHeight = false }) {
  return (
    <div
      className="iq-spinner-overlay"
      style={fullHeight ? { minHeight: '60vh' } : undefined}
    >
      <div className="spinner-border text-primary" role="status" aria-hidden="true" />
      <p className="mb-0 small iq-muted fw-medium">{text}</p>
    </div>
  );
}
