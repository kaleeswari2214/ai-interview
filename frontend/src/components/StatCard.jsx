import React from 'react';

export default function StatCard({ title, value, subtitle, icon, color = 'blue' }) {
  return (
    <div className="iq-card iq-card-hover p-3 p-lg-4 h-100">
      <div className="d-flex align-items-start justify-content-between gap-3">
        <div className="min-w-0">
          <div className="small iq-muted fw-medium mb-1">{title}</div>
          <div className="fs-3 fw-bold lh-sm mb-1">{value}</div>
          {subtitle && <div className="small iq-muted text-truncate">{subtitle}</div>}
        </div>
        <div className={`iq-stat-icon iq-stat-${color}`}>
          <i className={`bi ${icon}`} />
        </div>
      </div>
    </div>
  );
}
