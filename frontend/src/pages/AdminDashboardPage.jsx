import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { adminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getErrorMessage, getScoreVariant } from '../services/constants';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const { theme } = useTheme();
  const toast = useToast();
  const confirm = useConfirm();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [interviewSearch, setInterviewSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const res = await adminService.getStats();
      setStats(res);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load admin analytics.'));
    }
  }, [toast]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await adminService.listUsers({
        search: userSearch.trim() || undefined,
        limit: 50,
      });
      setUsers(res.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load users.'));
    }
  }, [userSearch, toast]);

  const loadInterviews = useCallback(async () => {
    try {
      const res = await adminService.listInterviews({
        search: interviewSearch.trim() || undefined,
        limit: 50,
      });
      setInterviews(res.interviews || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load interviews.'));
    }
  }, [interviewSearch, toast]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadStats(), loadUsers(), loadInterviews()]);
      setLoading(false);
    };
    init();
  }, [loadStats, loadUsers, loadInterviews]);

  const handleToggleStatus = async (u) => {
    try {
      await adminService.updateUserStatus(u.id, !u.is_active);
      toast.success(`User ${u.is_active ? 'deactivated' : 'activated'}.`);
      loadUsers();
      loadStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleChangeRole = async (u, nextRole) => {
    try {
      await adminService.updateUserRole(u.id, nextRole);
      toast.success(`Updated ${u.full_name}'s role to ${nextRole}.`);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteUser = async (u) => {
    const ok = await confirm({
      title: 'Delete User?',
      message: `Permanently delete ${u.full_name} (${u.email}) and all of their interview data?`,
      confirmLabel: 'Delete User',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await adminService.deleteUser(u.id);
      toast.success('User deleted.');
      loadUsers();
      loadInterviews();
      loadStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteInterview = async (item) => {
    const ok = await confirm({
      title: 'Delete Interview?',
      message: `Delete interview #${item.id} (${item.job_role}) belonging to ${item.user_name}?`,
      confirmLabel: 'Delete Interview',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await adminService.deleteInterview(item.id);
      toast.success('Interview deleted.');
      loadInterviews();
      loadStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner text="Loading admin dashboard..." fullHeight />;

  const summary = stats?.summary || {};
  const byCategory = stats?.interviewsByCategory || [];
  const byRole = stats?.interviewsByRole || [];
  const isDark = theme === 'dark';

  const roleChartData = {
    labels: byRole.map((r) => r.job_role),
    datasets: [
      {
        label: 'Interviews',
        data: byRole.map((r) => Number(r.count)),
        backgroundColor: '#2563eb',
        borderRadius: 6,
      },
    ],
  };

  const catChartData = {
    labels: byCategory.map((c) => c.category.replace(' Interview', '')),
    datasets: [
      {
        data: byCategory.map((c) => Number(c.count)),
        backgroundColor: [
          '#2563eb',
          '#10b981',
          '#f59e0b',
          '#6366f1',
          '#06b6d4',
          '#ec4899',
          '#8b5cf6',
          '#64748b',
        ],
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { precision: 0, color: isDark ? '#94a3b8' : '#64748b' },
        grid: { color: isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.07)' },
      },
      x: {
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
        grid: { display: false },
      },
    },
  };

  return (
    <div className="iq-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Admin Dashboard</h3>
          <p className="iq-muted small mb-0">
            Platform-wide analytics, role-based access control, and user/interview management.
          </p>
        </div>
        <div className="btn-group">
          {[
            { key: 'overview', label: 'Analytics' },
            { key: 'users', label: `Users (${summary.totalUsers ?? 0})` },
            { key: 'interviews', label: `Interviews (${summary.totalInterviews ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`btn btn-sm ${
                activeTab === tab.key ? 'btn-primary' : 'btn-outline-secondary'
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="row g-3 g-lg-4 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total Registered Users"
            value={summary.totalUsers ?? 0}
            subtitle="All accounts in MySQL"
            icon="bi-people"
            color="blue"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Active Users"
            value={summary.activeUsers ?? 0}
            subtitle="Enabled accounts"
            icon="bi-person-check"
            color="green"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total Interviews"
            value={summary.totalInterviews ?? 0}
            subtitle={`${summary.completedInterviews ?? 0} completed`}
            icon="bi-mic"
            color="amber"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Platform Avg Score"
            value={summary.completedInterviews ? `${Number(summary.averageScore).toFixed(1)}%` : '—'}
            subtitle="Completed evaluations"
            icon="bi-bar-chart-line"
            color="blue"
          />
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="iq-card p-4 h-100">
              <h6 className="fw-bold mb-1">Interviews by Job Role</h6>
              <div className="small iq-muted mb-3">Most practiced roles on the platform</div>
              {byRole.length > 0 ? (
                <div style={{ height: 280 }}>
                  <Bar data={roleChartData} options={chartOptions} />
                </div>
              ) : (
                <div className="text-center py-5 iq-muted small">No interview data yet.</div>
              )}
            </div>
          </div>

          <div className="col-lg-5">
            <div className="iq-card p-4 h-100">
              <h6 className="fw-bold mb-1">Interviews by Category</h6>
              <div className="small iq-muted mb-3">Distribution across interview types</div>
              {byCategory.length > 0 ? (
                <div style={{ height: 280 }}>
                  <Doughnut
                    data={catChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          position: 'bottom',
                          labels: { color: isDark ? '#cbd5e1' : '#334155', boxWidth: 12 },
                        },
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="text-center py-5 iq-muted small">No category data yet.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="iq-card p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h5 className="fw-bold mb-0">User Management</h5>
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ maxWidth: 260 }}
              placeholder="Search name or email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="table-responsive">
            <table className="table iq-table align-middle mb-0">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Interviews</th>
                  <th>Avg Score</th>
                  <th>Joined</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="fw-semibold">{u.full_name}</div>
                        <div className="small iq-muted">{u.email}</div>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: 110 }}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleChangeRole(u, e.target.value)}
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill px-2 py-1 ${
                            u.is_active ? 'iq-badge-success' : 'iq-badge-danger'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>{u.interview_count ?? 0}</td>
                      <td>
                        {u.avg_score !== null ? `${Number(u.avg_score).toFixed(1)}%` : '—'}
                      </td>
                      <td className="small iq-muted">{formatDate(u.created_at)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            disabled={isSelf}
                            onClick={() => handleToggleStatus(u)}
                          >
                            {u.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={isSelf}
                            onClick={() => handleDeleteUser(u)}
                            title="Delete user"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'interviews' && (
        <div className="iq-card p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h5 className="fw-bold mb-0">Interview Management</h5>
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ maxWidth: 260 }}
              placeholder="Search role or user..."
              value={interviewSearch}
              onChange={(e) => setInterviewSearch(e.target.value)}
            />
          </div>
          <div className="table-responsive">
            <table className="table iq-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Candidate</th>
                  <th>Job Role</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((item) => (
                  <tr key={item.id}>
                    <td className="small iq-muted">{formatDate(item.created_at)}</td>
                    <td>
                      <div className="fw-semibold">{item.user_name}</div>
                      <div className="small iq-muted">{item.user_email}</div>
                    </td>
                    <td>{item.job_role}</td>
                    <td>{item.category}</td>
                    <td>
                      <span
                        className={`badge rounded-pill px-2 py-1 ${
                          item.status === 'completed' ? 'iq-badge-success' : 'iq-badge-warning'
                        }`}
                      >
                        {item.status === 'completed' ? 'Completed' : 'In Progress'}
                      </span>
                    </td>
                    <td>
                      {item.final_score !== null ? (
                        <span className={`fw-bold text-${getScoreVariant(item.final_score)}`}>
                          {Number(item.final_score).toFixed(1)}%
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        {item.status === 'completed' && (
                          <Link
                            to={`/interviews/${item.id}/report`}
                            className="btn btn-sm btn-outline-primary"
                          >
                            Report
                          </Link>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDeleteInterview(item)}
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
        </div>
      )}
    </div>
  );
}
