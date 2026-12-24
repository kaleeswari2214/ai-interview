import React, { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

const ICON_MAP = {
  success: { icon: 'bi-check-circle-fill', color: 'text-success' },
  error: { icon: 'bi-exclamation-triangle-fill', color: 'text-danger' },
  warning: { icon: 'bi-exclamation-circle-fill', color: 'text-warning' },
  info: { icon: 'bi-info-circle-fill', color: 'text-primary' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const toast = {
    success: (msg, dur) => showToast(msg, 'success', dur),
    error: (msg, dur) => showToast(msg, 'error', dur ?? 5500),
    warning: (msg, dur) => showToast(msg, 'warning', dur),
    info: (msg, dur) => showToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="iq-toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((item) => {
          const meta = ICON_MAP[item.type] || ICON_MAP.info;
          return (
            <div key={item.id} className="iq-toast-item" role="alert">
              <i className={`bi ${meta.icon} ${meta.color} fs-5 mt-0 flex-shrink-0`} />
              <div className="flex-grow-1 small fw-medium">{item.message}</div>
              <button
                type="button"
                className="btn-close btn-sm flex-shrink-0"
                aria-label="Close"
                onClick={() => dismiss(item.id)}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
