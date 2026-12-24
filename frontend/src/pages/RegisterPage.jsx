import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/constants';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    job_title: '',
    password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (form.full_name.trim().length < 2)
      next.full_name = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Please enter a valid email address.';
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
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        job_title: form.job_title.trim(),
        password: form.password,
      });
      toast.success(`Account created! Welcome, ${res.user.full_name}.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start practicing realistic AI mock interviews today"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="full_name" className="form-label small fw-medium">
            Full Name
          </label>
          <input
            id="full_name"
            type="text"
            className={`form-control ${errors.full_name ? 'is-invalid' : ''}`}
            placeholder="Alex Johnson"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          {errors.full_name && <div className="invalid-feedback">{errors.full_name}</div>}
        </div>

        <div className="mb-3">
          <label htmlFor="email" className="form-label small fw-medium">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            className={`form-control ${errors.email ? 'is-invalid' : ''}`}
            placeholder="alex@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          {errors.email && <div className="invalid-feedback">{errors.email}</div>}
        </div>

        <div className="mb-3">
          <label htmlFor="job_title" className="form-label small fw-medium">
            Target Role <span className="iq-muted">(optional)</span>
          </label>
          <input
            id="job_title"
            type="text"
            className="form-control"
            placeholder="e.g., Full Stack Developer"
            value={form.job_title}
            onChange={(e) => setForm({ ...form, job_title: e.target.value })}
          />
        </div>

        <div className="mb-3">
          <label htmlFor="password" className="form-label small fw-medium">
            Password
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
            Confirm Password
          </label>
          <input
            id="confirm_password"
            type="password"
            className={`form-control ${errors.confirm_password ? 'is-invalid' : ''}`}
            placeholder="Re-enter your password"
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
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </button>
      </form>

      <p className="text-center small iq-muted mt-4 mb-0">
        Already have an account?{' '}
        <Link to="/login" className="fw-semibold text-decoration-none">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
