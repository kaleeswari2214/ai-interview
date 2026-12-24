import React from 'react';
import { getScoreVariant } from '../services/constants';

export default function ScoreProgressBar({ label, score }) {
  const numeric = Math.max(0, Math.min(100, Number(score) || 0));
  const variant = getScoreVariant(numeric);

  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <span className="small fw-medium">{label}</span>
        <span className={`small fw-bold text-${variant}`}>{numeric.toFixed(0)} / 100</span>
      </div>
      <div className="progress" style={{ height: 8, borderRadius: 99 }}>
        <div
          className={`progress-bar bg-${variant}`}
          role="progressbar"
          style={{ width: `${numeric}%`, borderRadius: 99, transition: 'width 0.45s ease' }}
          aria-valuenow={numeric}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
