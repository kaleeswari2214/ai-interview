import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/constants';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSentMessage(res.message);
      if (res.devResetUrl) {
        setDevResetUrl(res.devResetUrl);
      }
      toast.success('Reset instructions processed.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email to receive a password reset link"
    >
      {sentMessage ? (
        <div>
          <div className="alert alert-success small mb-3">
            <i className="bi bi-check-circle-fill me-2" />
            {sentMessage}
          </div>
          {devResetUrl && (
            <div className="alert alert-info small mb-3">
              <div className="fw-semibold mb-1">Local Development Reset Link</div>
              <a href={devResetUrl} className="text-break">
                {devResetUrl}
              </a>
            </div>
          )}
          <Link to="/login" className="btn btn-primary w-100">
            Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="email" className="form-label small fw-medium">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className={`form-control ${error ? 'is-invalid' : ''}`}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {error && <div className="invalid-feedback">{error}</div>}
          </div>

          <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Sending link...
              </>
            ) : (
              'Send Reset Link'
            )}
          </button>

          <p className="text-center small iq-muted mt-4 mb-0">
            Remembered your password?{' '}
            <Link to="/login" className="fw-semibold text-decoration-none">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
