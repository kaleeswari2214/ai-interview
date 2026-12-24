import React from 'react';
import ScoreProgressBar from './ScoreProgressBar';
import { getScoreVariant } from '../services/constants';

function FeedbackList({ title, icon, badgeClass, items }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className="iq-surface-subtle p-3 h-100">
      <div className="d-flex align-items-center gap-2 mb-2">
        <span className={`badge ${badgeClass} rounded-pill p-1 px-2`}>
          <i className={`bi ${icon}`} />
        </span>
        <h6 className="fw-bold mb-0 small text-uppercase">{title}</h6>
      </div>
      {list.length > 0 ? (
        <ul className="mb-0 ps-3 small" style={{ lineHeight: 1.65 }}>
          {list.map((item, idx) => (
            <li key={idx} className="mb-1">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-0 small iq-muted">None noted.</p>
      )}
    </div>
  );
}

export default function EvaluationPanel({ evaluation }) {
  if (!evaluation) return null;
  const overall = Math.round(Number(evaluation.overall_score) || 0);
  const variant = getScoreVariant(overall);

  return (
    <div className="iq-card p-3 p-md-4 iq-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 mb-3 border-bottom">
        <div>
          <span className="badge iq-badge-primary rounded-pill px-3 py-1 mb-2 fw-semibold">
            <i className="bi bi-stars me-1" />
            AI Answer Evaluation
          </span>
          <h5 className="fw-bold mb-0">Detailed Feedback</h5>
        </div>

        <div className="d-flex align-items-center gap-3">
          <div className="text-end">
            <div className="small iq-muted">Overall Score</div>
            <div className={`fs-2 fw-bold lh-1 text-${variant}`}>
              {overall}
              <span className="fs-6 iq-muted fw-normal">/100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Scores */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <ScoreProgressBar
            label="Technical Knowledge"
            score={evaluation.technical_knowledge_score}
          />
        </div>
        <div className="col-md-4">
          <ScoreProgressBar
            label="Answer Relevance"
            score={evaluation.answer_relevance_score}
          />
        </div>
        <div className="col-md-4">
          <ScoreProgressBar label="Clarity & Structure" score={evaluation.clarity_score} />
        </div>
      </div>

      {/* Narrative Feedback */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="iq-surface-subtle p-3 h-100">
            <h6 className="fw-bold small text-uppercase iq-muted mb-2">
              <i className="bi bi-check2-square me-1 text-primary" />
              Correctness
            </h6>
            <p className="mb-0 small" style={{ lineHeight: 1.65 }}>
              {evaluation.correctness_feedback}
            </p>
          </div>
        </div>
        <div className="col-md-4">
          <div className="iq-surface-subtle p-3 h-100">
            <h6 className="fw-bold small text-uppercase iq-muted mb-2">
              <i className="bi bi-cpu me-1 text-primary" />
              Technical Accuracy
            </h6>
            <p className="mb-0 small" style={{ lineHeight: 1.65 }}>
              {evaluation.technical_accuracy_feedback}
            </p>
          </div>
        </div>
        <div className="col-md-4">
          <div className="iq-surface-subtle p-3 h-100">
            <h6 className="fw-bold small text-uppercase iq-muted mb-2">
              <i className="bi bi-chat-square-quote me-1 text-primary" />
              Confidence & Communication
            </h6>
            <p className="mb-0 small" style={{ lineHeight: 1.65 }}>
              {evaluation.communication_feedback}
            </p>
          </div>
        </div>
      </div>

      {/* Strengths / Missed / Improve */}
      <div className="row g-3 mb-4">
        <div className="col-lg-4">
          <FeedbackList
            title="What You Did Well"
            icon="bi-check-lg"
            badgeClass="iq-badge-success"
            items={evaluation.what_you_did_well}
          />
        </div>
        <div className="col-lg-4">
          <FeedbackList
            title="What You Missed"
            icon="bi-exclamation-lg"
            badgeClass="iq-badge-warning"
            items={evaluation.what_you_missed}
          />
        </div>
        <div className="col-lg-4">
          <FeedbackList
            title="Areas to Improve"
            icon="bi-arrow-up-right"
            badgeClass="iq-badge-danger"
            items={evaluation.areas_to_improve}
          />
        </div>
      </div>

      {/* Improved Answer */}
      <div className="iq-surface-subtle p-3 p-md-4 mb-3">
        <h6 className="fw-bold mb-2 d-flex align-items-center gap-2">
          <i className="bi bi-lightbulb-fill text-warning" />
          Sample Improved Answer
        </h6>
        <p className="mb-0 small iq-answer-text">{evaluation.improved_answer}</p>
      </div>

      {/* Recommended Topics */}
      {Array.isArray(evaluation.recommended_topics) &&
        evaluation.recommended_topics.length > 0 && (
          <div>
            <div className="small fw-semibold iq-muted mb-2">
              <i className="bi bi-book me-1" />
              Recommended Topics to Study
            </div>
            <div className="d-flex flex-wrap gap-2">
              {evaluation.recommended_topics.map((topic, idx) => (
                <span key={idx} className="badge iq-badge-primary rounded-pill px-3 py-2 fw-medium">
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}
    </div>
  );
}
