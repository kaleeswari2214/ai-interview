import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { dashboardService } from '../services/dashboardService';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, getErrorMessage, getScoreVariant } from '../services/constants';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

export default function DashboardPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await dashboardService.getStats();
        if (active) setData(res);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load dashboard analytics.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner text="Loading your dashboard..." fullHeight />;

  if (error) {
    return (
      <div className="alert alert-danger d-flex align-items-center justify-content-between">
        <span>
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
        </span>
        <button className="btn btn-sm btn-outline-danger" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const trend = data?.scoreTrend || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const recentHistory = data?.recentHistory || [];

  const isDark = theme === 'dark';
  const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.07)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const lineData = {
    labels: trend.map((t, idx) => `#${idx + 1} ${formatDate(t.date)}`),
    datasets: [
      {
        label: 'Score (%)',
        data: trend.map((t) => Number(t.score)),
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        tension: 0.35,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `Score: ${ctx.parsed.y.toFixed(1)}%`,
        },
      },
    },
    scales: {
      y: {
        min: 0,
        max: 100,
        grid: { color: gridColor },
        ticks: { color: tickColor },
      },
      x: {
        grid: { display: false },
        ticks: { color: tickColor, maxRotation: 20 },
      },
    },
  };

  const barData = {
    labels: categoryBreakdown.map((c) => c.category.replace(' Interview', '')),
    datasets: [
      {
        label: 'Avg Score (%)',
        data: categoryBreakdown.map((c) => Number(c.avg_score)),
        backgroundColor: '#3b82f6',
        borderRadius: 6,
        maxBarThickness: 44,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        min: 0,
        max: 100,
        grid: { color: gridColor },
        ticks: { color: tickColor },
      },
      x: {
        grid: { display: false },
        ticks: { color: tickColor },
      },
    },
  };

  return (
    <div className="iq-fade-in">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Welcome back, {user?.full_name?.split(' ')[0]}</h3>
          <p className="iq-muted small mb-0">
            Track your mock interview performance and focus on your next milestone.
          </p>
        </div>
        <Link to="/interviews/new" className="btn btn-primary px-4 py-2 fw-semibold">
          <i className="bi bi-plus-circle me-2" />
          Start New Interview
        </Link>
      </div>

      {/* KPI Row */}
      <div className="row g-3 g-lg-4 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total Interviews"
            value={stats.totalInterviews ?? 0}
            subtitle={`${stats.inProgressInterviews ?? 0} in progress`}
            icon="bi-collection"
            color="blue"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Average Score"
            value={stats.completedInterviews ? `${Number(stats.averageScore).toFixed(1)}%` : '—'}
            subtitle="Across completed sessions"
            icon="bi-graph-up-arrow"
            color="amber"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Completed Interviews"
            value={stats.completedInterviews ?? 0}
            subtitle="Full reports generated"
            icon="bi-check2-circle"
            color="green"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Best Performance"
            value={stats.bestPerformance !== null && stats.bestPerformance !== undefined ? `${Number(stats.bestPerformance).toFixed(1)}%` : '—'}
            subtitle={stats.bestRole || 'Complete an interview'}
            icon="bi-trophy"
            color="blue"
          />
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="row g-3 g-lg-4 mb-4">
        <div className="col-lg-7">
          <div className="iq-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h6 className="fw-bold mb-0">Performance Trend</h6>
                <div className="small iq-muted">Scores from your completed interviews</div>
              </div>
            </div>
            {trend.length > 0 ? (
              <div style={{ height: 260 }}>
                <Line data={lineData} options={lineOptions} />
              </div>
            ) : (
              <EmptyState
                icon="bi-activity"
                title="No score trend yet"
                description="Complete your first mock interview to unlock your performance analytics chart."
              />
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="iq-card p-3 p-md-4 h-100">
            <div className="mb-3">
              <h6 className="fw-bold mb-0">Category Averages</h6>
              <div className="small iq-muted">Average score by interview category</div>
            </div>
            {categoryBreakdown.length > 0 ? (
              <div style={{ height: 260 }}>
                <Bar data={barData} options={barOptions} />
              </div>
            ) : (
              <EmptyState
                icon="bi-bar-chart"
                title="No category data yet"
                description="Practice across technical, HR, and coding categories to compare your strengths."
              />
            )}
          </div>
        </div>
      </div>

      {/* Recent Interview History */}
      <div className="iq-card p-3 p-md-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h6 className="fw-bold mb-0">Recent Interview History</h6>
            <div className="small iq-muted">Your latest sessions saved in MySQL</div>
          </div>
          <Link to="/history" className="btn btn-soft-primary btn-sm px-3">
            View All
          </Link>
        </div>

        {recentHistory.length === 0 ? (
          <EmptyState
            icon="bi-mic"
            title="Start your first mock interview"
            description="Choose a job role, experience level, and category. AI will ask tailored questions and evaluate every response."
            action={
              <Link to="/interviews/new" className="btn btn-primary px-4">
                <i className="bi bi-plus-circle me-2" />
                Start New Interview
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table iq-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Job Role</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((item) => {
                  const scoreVariant =
                    item.final_score !== null ? getScoreVariant(item.final_score) : 'secondary';
                  return (
                    <tr key={item.id}>
                      <td className="small iq-muted">{formatDate(item.created_at)}</td>
                      <td className="fw-semibold">{item.job_role}</td>
                      <td>{item.category}</td>
                      <td>
                        <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                          {item.difficulty}
                        </span>
                      </td>
                      <td>
                        {item.status === 'completed' ? (
                          <span className="badge iq-badge-success rounded-pill px-2 py-1">
                            Completed
                          </span>
                        ) : (
                          <span className="badge iq-badge-warning rounded-pill px-2 py-1">
                            In Progress
                          </span>
                        )}
                      </td>
                      <td>
                        {item.final_score !== null ? (
                          <span className={`fw-bold text-${scoreVariant}`}>
                            {Number(item.final_score).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="iq-muted">—</span>
                        )}
                      </td>
                      <td className="text-end">
                        {item.status === 'completed' ? (
                          <Link
                            to={`/interviews/${item.id}/report`}
                            className="btn btn-sm btn-outline-primary"
                          >
                            View Report
                          </Link>
                        ) : (
                          <Link
                            to={`/interviews/${item.id}/room`}
                            className="btn btn-sm btn-primary"
                          >
                            Resume
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
