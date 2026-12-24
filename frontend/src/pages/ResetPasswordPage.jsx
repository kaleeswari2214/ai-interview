import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/constants';

export default function ResetPasswordPage() {
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const token = paramToken || searchParams.get('token') || '';
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirm_password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (form.password.length < 8)
      next.password = 'Password must be at least 8 characters long.';
    else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(form.password))
      next.password = 'Include at least one letter and one number.';
    if (form.confirm_password !== form.password)
      next.confirm_password = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Reset token is missing.');
      return;
    }
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await authService.resetPassword({ token, password: form.password });
      toast.success(res.message || 'Password updated successfully.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid or expired reset link.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Reset password" subtitle="Choose a new secure password for your account">
      {!token ? (
        <div className="text-center">
          <div className="alert alert-danger small">
            Invalid reset link. Please request a new password reset email.
          </div>
          <Link to="/forgot-password" className="btn btn-primary w-100">
            Request New Link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="password" className="form-label small fw-medium">
              New Password
            </label>
            <input
              id="password"
              type="password"
              className={`form-control ${errors.password ? 'is-invalid' : ''}`}
              placeholder="Min 8 chars, letters & numbers"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {errors.password && <div className="invalid-feedback">{errors.password}</div>}
          </div>

          <div className="mb-4">
            <label htmlFor="confirm_password" className="form-label small fw-medium">
              Confirm New Password
            </label>
            <input
              id="confirm_password"
              type="password"
              className={`form-control ${errors.confirm_password ? 'is-invalid' : ''}`}
              placeholder="Re-enter your new password"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
            />
            {errors.confirm_password && (
              <div className="invalid-feedback">{errors.confirm_password}</div>
            )}
          </div>

          <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Updating password...
              </>
            ) : (
              'Reset Password'
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
