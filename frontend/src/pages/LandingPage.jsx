import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const FEATURES = [
  {
    icon: 'bi-cpu',
    title: 'Role-Specific AI Questions',
    desc: 'Tailored technical, HR, coding, and database questions adapted to your exact role and experience level.',
  },
  {
    icon: 'bi-mic',
    title: 'Voice & Text Input',
    desc: 'Practice speaking naturally with real-time Web Speech API transcription or type your detailed answers.',
  },
  {
    icon: 'bi-graph-up-arrow',
    title: 'Deep Answer Evaluation',
    desc: 'Receive instant scores across technical knowledge, relevance, clarity, plus improved sample answers.',
  },
  {
    icon: 'bi-file-earmark-pdf',
    title: 'Downloadable PDF Reports',
    desc: 'Complete readiness breakdown with strong areas, gaps, AI recommendations, and question-wise review.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-vh-100 d-flex flex-column">
      <nav
        className="iq-navbar px-3 px-lg-5 d-flex align-items-center justify-content-between"
        style={{ backgroundColor: 'var(--iq-surface)' }}
      >
        <Link to="/" className="text-decoration-none d-flex align-items-center gap-2">
          <span className="iq-brand-icon">
            <i className="bi bi-mic-fill" />
          </span>
          <span className="fw-bold fs-5 text-body">IntervIQ AI</span>
        </Link>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
            style={{ width: 34, height: 34 }}
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun'}`} />
          </button>
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm px-3">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline-secondary btn-sm px-3">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm px-3">
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="flex-grow-1">
        <section className="container py-5 my-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6 iq-fade-in">
              <span className="badge iq-badge-primary rounded-pill px-3 py-2 mb-3 fw-semibold">
                <i className="bi bi-stars me-1" />
                Powered by Live AI Evaluation
              </span>
              <h1 className="display-5 fw-bold mb-3 lh-sm">
                Master Your Next Technical &amp; HR Interview
              </h1>
              <p className="lead iq-muted mb-4" style={{ fontSize: '1.08rem' }}>
                Simulate realistic mock interviews with adaptive AI follow-up questions,
                voice-to-text answers, instant rubric-based scoring, and comprehensive PDF
                performance reports.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link
                  to={isAuthenticated ? '/interviews/new' : '/register'}
                  className="btn btn-primary btn-lg px-4 fs-6 fw-semibold"
                >
                  <i className="bi bi-play-circle me-2" />
                  Start Practicing Free
                </Link>
                <Link
                  to={isAuthenticated ? '/dashboard' : '/login'}
                  className="btn btn-outline-secondary btn-lg px-4 fs-6"
                >
                  Sign In to Account
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-4 mt-4 pt-2 small iq-muted">
                <span>
                  <i className="bi bi-check-circle-fill text-success me-1" />
                  10+ Job Roles
                </span>
                <span>
                  <i className="bi bi-check-circle-fill text-success me-1" />
                  Voice &amp; Text Input
                </span>
                <span>
                  <i className="bi bi-check-circle-fill text-success me-1" />
                  Follow-up Questions
                </span>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="iq-card p-4 shadow-sm">
                <div className="d-flex align-items-center justify-content-between mb-3 pb-3 border-bottom">
                  <div>
                    <div className="small iq-muted fw-medium">Sample Interview Session</div>
                    <div className="fw-bold">React Developer · Intermediate</div>
                  </div>
                  <span className="badge iq-badge-success rounded-pill px-3 py-2">
                    Score Preview
                  </span>
                </div>
                <div className="iq-surface-subtle p-3 mb-3">
                  <div className="small text-primary fw-semibold mb-1">Question 2 of 5 · Follow-up</div>
                  <p className="mb-0 small fw-medium">
                    When optimizing a large React list with frequent updates, how would you decide
                    between React.memo, useMemo, and list virtualization?
                  </p>
                </div>
                <div className="row g-2 mb-3">
                  {[
                    { label: 'Technical Knowledge', val: 'Strong focus on trade-offs' },
                    { label: 'Answer Relevance', val: 'Direct & structured' },
                    { label: 'Communication', val: 'Clear, beginner-friendly' },
                  ].map((row) => (
                    <div key={row.label} className="col-12">
                      <div className="d-flex justify-content-between align-items-center px-3 py-2 iq-surface-subtle small">
                        <span className="fw-medium">{row.label}</span>
                        <span className="iq-muted">{row.val}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="small iq-muted text-center">
                  All real scores and evaluations are generated dynamically by the AI API and stored
                  in MySQL.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container py-5 border-top">
          <div className="text-center mb-5">
            <h2 className="fw-bold mb-2">Everything You Need to Prepare</h2>
            <p className="iq-muted mx-auto" style={{ maxWidth: 560 }}>
              Built like a modern SaaS workspace so you can practice consistently, spot weak areas,
              and track measurable improvement over time.
            </p>
          </div>
          <div className="row g-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="col-md-6 col-lg-3">
                <div className="iq-card iq-card-hover p-4 h-100">
                  <div className="iq-stat-icon iq-stat-blue mb-3">
                    <i className={`bi ${f.icon}`} />
                  </div>
                  <h6 className="fw-bold mb-2">{f.title}</h6>
                  <p className="small iq-muted mb-0">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-top py-4 text-center small iq-muted">
        <div className="container">
          IntervIQ AI — Full Stack AI Mock Interview Platform (React, Bootstrap 5, Node.js,
          Express, MySQL)
        </div>
      </footer>
    </div>
  );
}
