import React from 'react';

export default function EmptyState({ icon = 'bi-inbox', title, description, action }) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3 iq-surface-subtle"
        style={{ width: 64, height: 64 }}
      >
        <i className={`bi ${icon} fs-3 iq-muted`} />
      </div>
      <h5 className="fw-bold mb-2">{title}</h5>
      <p className="iq-muted small mx-auto mb-3" style={{ maxWidth: 420 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
