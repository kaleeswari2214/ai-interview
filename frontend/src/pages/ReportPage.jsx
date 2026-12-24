import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { interviewService } from '../services/interviewService';
import { exportInterviewReportPdf } from '../services/pdfExport';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EvaluationPanel from '../components/EvaluationPanel';
import {
  formatDateTime,
  formatDuration,
  getErrorMessage,
  getReadinessBadgeClass,
  getScoreVariant,
} from '../services/constants';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function ReportPage() {
  const { id } = useParams();
  const { theme } = useTheme();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedIds, setExpandedIds] = useState([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await interviewService.getReport(id);
        if (active) {
          setData(res);
          setExpandedIds([]);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load interview report.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const toggleQuestion = (qId) => {
    setExpandedIds((prev) =>
      prev.includes(qId) ? prev.filter((item) => item !== qId) : [...prev, qId]
    );
  };

  const toggleAllQuestions = () => {
    const allIds = (data?.questions || []).map((q) => q.id);
    setExpandedIds((prev) => (prev.length === allIds.length ? [] : allIds));
  };

  const handleDownloadPdf = () => {
    try {
      exportInterviewReportPdf(data);
      toast.success('PDF report downloaded.');
    } catch {
      toast.error('Failed to generate PDF report.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading your performance report..." fullHeight />;

  if (error || !data) {
    return (
      <div className="iq-card p-4 text-center">
        <i className="bi bi-exclamation-circle text-danger fs-1 mb-2" />
        <h5 className="fw-bold">Report Unavailable</h5>
        <p className="iq-muted small mb-3">{error || 'This interview report was not found.'}</p>
        <Link to="/history" className="btn btn-primary btn-sm px-3">
          Back to History
        </Link>
      </div>
    );
  }

  const { interview, report, questions } = data;
  const pct = Number(report.overall_percentage) || 0;
  const scoreVariant = getScoreVariant(pct);
  const isDark = theme === 'dark';

  const chartData = {
    labels: (questions || []).map((q) => `Q${q.question_number}`),
    datasets: [
      {
        label: 'Overall Score',
        data: (questions || []).map((q) => Number(q.evaluation?.overall_score || 0)),
        backgroundColor: '#2563eb',
        borderRadius: 6,
      },
      {
        label: 'Technical Score',
        data: (questions || []).map((q) => Number(q.evaluation?.technical_knowledge_score || 0)),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: isDark ? '#e2e8f0' : '#334155' },
      },
    },
    scales: {
      y: {
        min: 0,
        max: 100,
        grid: { color: isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.07)' },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
    },
  };

  return (
    <div className="iq-fade-in">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <Link to="/history" className="small text-decoration-none iq-muted d-inline-block mb-1">
            <i className="bi bi-arrow-left me-1" />
            Back to Interview History
          </Link>
          <h3 className="fw-bold mb-1">Final Interview Report</h3>
          <p className="iq-muted small mb-0">
            {interview.job_role} · {interview.category} · {interview.difficulty} · Completed{' '}
            {formatDateTime(interview.completed_at || report.generated_at)}
          </p>
        </div>

        <div className="d-flex gap-2">
          <button type="button" className="btn btn-primary px-4" onClick={handleDownloadPdf}>
            <i className="bi bi-file-earmark-pdf me-2" />
            Download PDF Report
          </button>
          <Link to="/interviews/new" className="btn btn-outline-secondary">
            Practice Again
          </Link>
        </div>
      </div>

      {/* Summary Banner Card */}
      <div className="iq-card p-4 mb-4">
        <div className="row align-items-center g-4">
          <div className="col-auto">
            <div
              className="iq-score-circle"
              style={{
                borderColor:
                  scoreVariant === 'success'
                    ? 'var(--iq-success)'
                    : scoreVariant === 'warning'
                    ? 'var(--iq-warning)'
                    : scoreVariant === 'danger'
                    ? 'var(--iq-danger)'
                    : 'var(--iq-primary)',
              }}
            >
              <div className={`fs-3 fw-bold lh-1 text-${scoreVariant}`}>{pct.toFixed(0)}%</div>
              <div className="small iq-muted mt-1">Overall</div>
            </div>
          </div>

          <div className="col">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span
                className={`badge rounded-pill px-3 py-2 fw-semibold ${getReadinessBadgeClass(
                  report.readiness_level
                )}`}
              >
                <i className="bi bi-award me-1" />
                {report.readiness_level}
              </span>
              <span className="badge iq-badge-neutral rounded-pill px-3 py-2">
                Score: {Number(report.total_score).toFixed(0)} / {Number(report.max_score).toFixed(0)}
              </span>
              <span className="badge iq-badge-neutral rounded-pill px-3 py-2">
                Duration: {formatDuration(interview.duration_seconds)}
              </span>
              <span className="badge iq-badge-neutral rounded-pill px-3 py-2">
                Answered: {report.answered_count} / {interview.total_questions}
              </span>
            </div>
            <p className="mb-0 iq-muted small" style={{ lineHeight: 1.65 }}>
              {report.summary_text}
            </p>
          </div>
        </div>
      </div>

      {/* Strong / Weak / Recommendations */}
      <div className="row g-3 g-lg-4 mb-4">
        <div className="col-lg-4">
          <div className="iq-card p-4 h-100">
            <h6 className="fw-bold mb-3 text-success">
              <i className="bi bi-check-circle-fill me-2" />
              Strong Areas
            </h6>
            <ul className="mb-0 ps-3 small" style={{ lineHeight: 1.7 }}>
              {(report.strong_areas || []).map((item, idx) => (
                <li key={idx} className="mb-1">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="iq-card p-4 h-100">
            <h6 className="fw-bold mb-3 text-warning">
              <i className="bi bi-exclamation-circle-fill me-2" />
              Weak Areas
            </h6>
            <ul className="mb-0 ps-3 small" style={{ lineHeight: 1.7 }}>
              {(report.weak_areas || []).map((item, idx) => (
                <li key={idx} className="mb-1">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="iq-card p-4 h-100">
            <h6 className="fw-bold mb-3 text-primary">
              <i className="bi bi-stars me-2" />
              AI Recommendations
            </h6>
            <ul className="mb-0 ps-3 small" style={{ lineHeight: 1.7 }}>
              {(report.ai_recommendations || []).map((item, idx) => (
                <li key={idx} className="mb-1">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Question Score Chart */}
      <div className="iq-card p-4 mb-4">
        <h6 className="fw-bold mb-1">Question-wise Score Breakdown</h6>
        <div className="small iq-muted mb-3">
          Comparing your overall and technical knowledge scores across each question
        </div>
        <div style={{ height: 260 }}>
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Question-wise Evaluation Accordion (All Q&A in one place — click to reveal answer & marks) */}
      <div className="iq-card p-3 p-md-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-0">All Questions &amp; Answers</h5>
            <div className="small iq-muted">
              Click any question below to view your answer, marks, feedback, and sample improved
              answer
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={toggleAllQuestions}
          >
            <i
              className={`bi ${
                expandedIds.length === (questions || []).length
                  ? 'bi-arrows-collapse'
                  : 'bi-arrows-expand'
              } me-1`}
            />
            {expandedIds.length === (questions || []).length
              ? 'Hide All Answers'
              : 'Show All Answers'}
          </button>
        </div>
        <div className="d-flex flex-column gap-3">
          {(questions || []).map((q) => {
            const isOpen = expandedIds.includes(q.id);
            const qScore = q.evaluation ? Number(q.evaluation.overall_score).toFixed(0) : null;
            return (
              <div key={q.id} className="border rounded-3 overflow-hidden" style={{ borderColor: 'var(--iq-border)' }}>
                <button
                  type="button"
                  className="btn w-100 text-start p-3 d-flex align-items-center justify-content-between gap-3"
                  style={{ backgroundColor: 'var(--iq-surface-subtle)', color: 'var(--iq-text)' }}
                  onClick={() => toggleQuestion(q.id)}
                >
                  <div className="min-w-0">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="badge bg-primary rounded-pill">Q{q.question_number}</span>
                      {q.question_type === 'follow_up' && (
                        <span className="badge iq-badge-warning rounded-pill">Follow-up</span>
                      )}
                      {q.topic_tag && (
                        <span className="badge iq-badge-neutral rounded-pill">{q.topic_tag}</span>
                      )}
                    </div>
                    <div className="fw-semibold small">{q.question_text}</div>
                  </div>
                  <div className="d-flex align-items-center gap-3 flex-shrink-0">
                    {qScore !== null ? (
                      <span className={`fw-bold text-${getScoreVariant(qScore)}`}>{qScore}/100</span>
                    ) : (
                      <span className="small iq-muted">Unanswered</span>
                    )}
                    <span className="small iq-muted d-none d-sm-inline">
                      {isOpen ? 'Hide' : 'View Answer'}
                    </span>
                    <i className={`bi ${isOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} />
                  </div>
                </button>

                {isOpen && (
                  <div className="p-3 p-md-4 border-top" style={{ borderColor: 'var(--iq-border)' }}>
                    <div className="iq-surface-subtle p-3 mb-3">
                      <div className="small fw-semibold iq-muted mb-1">Your Answer</div>
                      <p className="mb-0 small iq-answer-text">
                        {q.answer?.answer_text || 'No answer was submitted for this question.'}
                      </p>
                    </div>
                    {(q.correct_answer || q.evaluation?.improved_answer) && (
                      <div
                        className="p-3 mb-3 rounded-3 border"
                        style={{
                          backgroundColor: 'var(--iq-success-soft)',
                          borderColor: 'var(--iq-success)',
                        }}
                      >
                        <div className="small fw-bold text-success mb-1">
                          <i className="bi bi-check-circle-fill me-1" />
                          Correct Answer
                        </div>
                        <p className="mb-0 small iq-answer-text">
                          {q.correct_answer || q.evaluation.improved_answer}
                        </p>
                      </div>
                    )}
                    {q.evaluation && <EvaluationPanel evaluation={q.evaluation} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
