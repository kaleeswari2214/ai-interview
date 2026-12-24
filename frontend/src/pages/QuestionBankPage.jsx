import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { interviewService } from '../services/interviewService';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_CATEGORIES,
  JOB_ROLES,
  formatDate,
  getErrorMessage,
  getScoreVariant,
} from '../services/constants';

export default function QuestionBankPage() {
  const toast = useToast();

  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    job_role: '',
    category: '',
    difficulty: '',
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [correctAnswers, setCorrectAnswers] = useState({});
  const [visibleIds, setVisibleIds] = useState({});
  const [loadingId, setLoadingId] = useState(null);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await interviewService.getQuestionBank({
        page,
        limit: 15,
        search: filters.search.trim() || undefined,
        job_role: filters.job_role || undefined,
        category: filters.category || undefined,
        difficulty: filters.difficulty || undefined,
      });
      setQuestions(res.questions || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load stored questions.'));
    } finally {
      setLoading(false);
    }
  }, [page, filters, toast]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const handleToggleAnswer = async (q) => {
    if (visibleIds[q.id]) {
      setVisibleIds((prev) => ({ ...prev, [q.id]: false }));
      return;
    }
    if (correctAnswers[q.id]) {
      setVisibleIds((prev) => ({ ...prev, [q.id]: true }));
      return;
    }

    setLoadingId(q.id);
    try {
      const res = await interviewService.getCorrectAnswer(q.interview_id, q.id);
      setCorrectAnswers((prev) => ({ ...prev, [q.id]: res.correct_answer }));
      setVisibleIds((prev) => ({ ...prev, [q.id]: true }));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to load correct answer.'));
    } finally {
      setLoadingId(null);
    }
  };

  const resetFilters = () => {
    setFilters({ search: '', job_role: '', category: '', difficulty: '' });
    setPage(1);
  };

  return (
    <div className="iq-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <h3 className="fw-bold mb-0">Question Bank</h3>
            <span className="badge iq-badge-primary rounded-pill px-3 py-1">
              {pagination.total} Stored
            </span>
          </div>
          <p className="iq-muted small mb-0">
            Every interview question asked to you is saved here in one place. Every new interview
            automatically generates fresh, non-repeating questions.
          </p>
        </div>
        <Link to="/interviews/new" className="btn btn-primary px-4">
          <i className="bi bi-plus-circle me-2" />
          New Interview (Fresh Qs)
        </Link>
      </div>

      {/* Filters */}
      <div className="iq-card p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small fw-medium mb-1">Search Questions</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search keyword or topic..."
              value={filters.search}
              onChange={(e) => {
                setFilters({ ...filters, search: e.target.value });
                setPage(1);
              }}
            />
          </div>
          <div className="col-sm-4 col-md-3">
            <label className="form-label small fw-medium mb-1">Job Role</label>
            <select
              className="form-select form-select-sm"
              value={filters.job_role}
              onChange={(e) => {
                setFilters({ ...filters, job_role: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All Roles</option>
              {JOB_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-4 col-md-2">
            <label className="form-label small fw-medium mb-1">Category</label>
            <select
              className="form-select form-select-sm"
              value={filters.category}
              onChange={(e) => {
                setFilters({ ...filters, category: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {INTERVIEW_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-4 col-md-2">
            <label className="form-label small fw-medium mb-1">Difficulty</label>
            <select
              className="form-select form-select-sm"
              value={filters.difficulty}
              onChange={(e) => {
                setFilters({ ...filters, difficulty: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All Levels</option>
              {DIFFICULTY_LEVELS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm w-100"
              onClick={resetFilters}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Stored Questions List */}
      {loading ? (
        <div className="iq-card p-4">
          <LoadingSpinner text="Loading your stored questions..." />
        </div>
      ) : questions.length === 0 ? (
        <div className="iq-card p-4">
          <EmptyState
            icon="bi-journal-bookmark"
            title="No stored questions found"
            description="Start a mock interview and every AI-generated question will be automatically saved here for revision."
            action={
              <Link to="/interviews/new" className="btn btn-primary px-4">
                Start New Interview
              </Link>
            }
          />
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {questions.map((q) => {
            const isOpen = Boolean(visibleIds[q.id] && correctAnswers[q.id]);
            return (
              <div key={q.id} className="iq-card p-3 p-md-4">
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                      <span className="badge bg-primary rounded-pill">
                        Q{q.question_number}
                      </span>
                      <span className="badge iq-badge-primary rounded-pill px-2 py-1">
                        {q.job_role}
                      </span>
                      <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                        {q.category}
                      </span>
                      <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                        {q.difficulty}
                      </span>
                      {q.topic_tag && (
                        <span className="small iq-muted">· {q.topic_tag}</span>
                      )}
                      <span className="small iq-muted">· {formatDate(q.created_at)}</span>
                    </div>

                    <h6 className="fw-semibold lh-base mb-2">{q.question_text}</h6>

                    {q.user_answer && (
                      <div className="iq-surface-subtle p-2 px-3 mt-2 small">
                        <span className="fw-semibold iq-muted me-1">Your Answer:</span>
                        <span className="iq-answer-text">{q.user_answer}</span>
                      </div>
                    )}
                  </div>

                  <div className="d-flex flex-column align-items-end gap-2 flex-shrink-0">
                    {q.score !== null && (
                      <span className={`badge bg-${getScoreVariant(q.score)} rounded-pill px-3 py-1`}>
                        {q.score.toFixed(0)} / 100
                      </span>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm ${isOpen ? 'btn-success' : 'btn-outline-success'}`}
                      onClick={() => handleToggleAnswer(q)}
                      disabled={loadingId === q.id}
                    >
                      {loadingId === q.id ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-1" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <i
                            className={`bi ${isOpen ? 'bi-eye-slash' : 'bi-lightbulb-fill'} me-1`}
                          />
                          {isOpen ? 'Hide Answer' : 'Show Correct Answer'}
                        </>
                      )}
                    </button>
                    <Link
                      to={
                        q.interview_status === 'completed'
                          ? `/interviews/${q.interview_id}/report`
                          : `/interviews/${q.interview_id}/room`
                      }
                      className="small text-decoration-none iq-muted"
                    >
                      {q.interview_status === 'completed' ? 'View Report' : 'Open Interview'}{' '}
                      <i className="bi bi-arrow-right" />
                    </Link>
                  </div>
                </div>

                {isOpen && (
                  <div
                    className="p-3 mt-3 rounded-3 border iq-fade-in"
                    style={{
                      backgroundColor: 'var(--iq-success-soft)',
                      borderColor: 'var(--iq-success)',
                    }}
                  >
                    <div className="small fw-bold text-success mb-1">
                      <i className="bi bi-check-circle-fill me-1" />
                      Correct Answer
                    </div>
                    <p className="mb-0 small iq-answer-text">{correctAnswers[q.id]}</p>
                  </div>
                )}
              </div>
            );
          })}

          {pagination.totalPages > 1 && (
            <div className="iq-card p-3 d-flex justify-content-between align-items-center">
              <span className="small iq-muted">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} stored
                questions)
              </span>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
