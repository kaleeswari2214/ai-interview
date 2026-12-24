import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { interviewService } from '../services/interviewService';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_CATEGORIES,
  formatDate,
  getErrorMessage,
  getScoreVariant,
} from '../services/constants';

export default function HistoryPage() {
  const toast = useToast();
  const confirm = useConfirm();

  const [interviews, setInterviews] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    difficulty: '',
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await interviewService.listInterviews({
        page,
        limit: 10,
        search: filters.search.trim() || undefined,
        status: filters.status || undefined,
        category: filters.category || undefined,
        difficulty: filters.difficulty || undefined,
      });
      setInterviews(res.interviews || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load interview history.'));
    } finally {
      setLoading(false);
    }
  }, [page, filters, toast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete Interview?',
      message: `Are you sure you want to permanently delete your ${item.job_role} (${item.category}) interview and its report?`,
      confirmLabel: 'Delete Interview',
      variant: 'danger',
    });
    if (!ok) return;

    setDeletingId(item.id);
    try {
      await interviewService.deleteInterview(item.id);
      toast.success('Interview deleted.');
      loadHistory();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete interview.'));
    } finally {
      setDeletingId(null);
    }
  };

  const resetFilters = () => {
    setFilters({ search: '', status: '', category: '', difficulty: '' });
    setPage(1);
  };

  return (
    <div className="iq-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Interview History</h3>
          <p className="iq-muted small mb-0">
            Review past sessions, inspect full AI reports, or resume in-progress interviews.
          </p>
        </div>
        <Link to="/interviews/new" className="btn btn-primary px-4">
          <i className="bi bi-plus-circle me-2" />
          New Interview
        </Link>
      </div>

      {/* Filters */}
      <div className="iq-card p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small fw-medium mb-1">Search Role</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="e.g., React Developer"
              value={filters.search}
              onChange={(e) => {
                setFilters({ ...filters, search: e.target.value });
                setPage(1);
              }}
            />
          </div>
          <div className="col-sm-4 col-md-2">
            <label className="form-label small fw-medium mb-1">Status</label>
            <select
              className="form-select form-select-sm"
              value={filters.status}
              onChange={(e) => {
                setFilters({ ...filters, status: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In Progress</option>
            </select>
          </div>
          <div className="col-sm-4 col-md-3">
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
              title="Clear filters"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="iq-card p-3 p-md-4">
        {loading ? (
          <LoadingSpinner text="Loading interview history..." />
        ) : interviews.length === 0 ? (
          <EmptyState
            icon="bi-clock-history"
            title="No interviews found"
            description="No mock interviews match your current filters. Start a new session to begin practicing."
            action={
              <Link to="/interviews/new" className="btn btn-primary px-4">
                Start New Interview
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="table iq-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Interview Date</th>
                    <th>Job Role</th>
                    <th>Category</th>
                    <th>Difficulty</th>
                    <th>Questions</th>
                    <th>Final Score</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {interviews.map((item) => (
                    <tr key={item.id}>
                      <td className="small iq-muted">{formatDate(item.created_at)}</td>
                      <td>
                        <div className="fw-semibold">{item.job_role}</div>
                        <div className="small iq-muted">{item.experience_level}</div>
                      </td>
                      <td>{item.category}</td>
                      <td>
                        <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                          {item.difficulty}
                        </span>
                      </td>
                      <td>
                        {item.answered_count ?? 0} / {item.total_questions}
                      </td>
                      <td>
                        {item.status === 'completed' && item.final_score !== null ? (
                          <span className={`fw-bold text-${getScoreVariant(item.final_score)}`}>
                            {Number(item.final_score).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="badge iq-badge-warning rounded-pill px-2 py-1">
                            In Progress
                          </span>
                        )}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          {item.status === 'completed' ? (
                            <Link
                              to={`/interviews/${item.id}/report`}
                              className="btn btn-sm btn-outline-primary"
                            >
                              <i className="bi bi-file-earmark-text me-1" />
                              View Report
                            </Link>
                          ) : (
                            <Link
                              to={`/interviews/${item.id}/room`}
                              className="btn btn-sm btn-primary"
                            >
                              <i className="bi bi-play-fill me-1" />
                              Resume
                            </Link>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                            title="Delete interview"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center pt-3 mt-3 border-top">
                <span className="small iq-muted">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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
          </>
        )}
      </div>
    </div>
  );
}
