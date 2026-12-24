import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DIFFICULTY_LEVELS,
  EXPERIENCE_LEVELS,
  INTERVIEW_CATEGORIES,
  JOB_ROLES,
  QUESTION_COUNTS,
  getErrorMessage,
} from '../services/constants';
import { interviewService } from '../services/interviewService';
import { useToast } from '../context/ToastContext';

export default function StartInterviewPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [config, setConfig] = useState({
    job_role: JOB_ROLES[0],
    experience_level: EXPERIENCE_LEVELS[0],
    category: INTERVIEW_CATEGORIES[0],
    difficulty: 'Intermediate',
    total_questions: 5,
  });
  const [creating, setCreating] = useState(false);

  const handleStart = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await interviewService.createInterview(config);
      toast.success('Interview created! Question 1 is ready.');
      navigate(`/interviews/${res.interview.id}/room`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to start interview. Please check AI API configuration.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="iq-fade-in">
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Configure Your Mock Interview</h3>
        <p className="iq-muted small mb-0">
          Customize your session below. Our AI interviewer generates tailored questions and adaptive
          follow-ups based on your answers.
        </p>
      </div>

      <form onSubmit={handleStart}>
        <div className="row g-4">
          <div className="col-lg-8">
            {/* Job Role */}
            <div className="iq-card p-3 p-md-4 mb-4">
              <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-briefcase text-primary" />
                1. Select Job Role
              </h6>
              <div className="row g-2">
                {JOB_ROLES.map((role) => (
                  <div key={role} className="col-sm-6 col-md-4">
                    <button
                      type="button"
                      className={`iq-option-card ${config.job_role === role ? 'selected' : ''}`}
                      onClick={() => setConfig({ ...config, job_role: role })}
                    >
                      {role}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Category */}
            <div className="iq-card p-3 p-md-4 mb-4">
              <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-tags text-primary" />
                2. Interview Category
              </h6>
              <div className="row g-2">
                {INTERVIEW_CATEGORIES.map((category) => (
                  <div key={category} className="col-sm-6 col-md-4">
                    <button
                      type="button"
                      className={`iq-option-card ${config.category === category ? 'selected' : ''}`}
                      onClick={() => setConfig({ ...config, category })}
                    >
                      {category}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Experience & Difficulty & Count */}
            <div className="iq-card p-3 p-md-4">
              <div className="mb-4">
                <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                  <i className="bi bi-award text-primary" />
                  3. Experience Level
                </h6>
                <div className="d-flex flex-wrap gap-2">
                  {EXPERIENCE_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`iq-option-card w-auto px-3 ${
                        config.experience_level === level ? 'selected' : ''
                      }`}
                      onClick={() => setConfig({ ...config, experience_level: level })}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row g-4">
                <div className="col-md-6">
                  <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-speedometer2 text-primary" />
                    4. Difficulty
                  </h6>
                  <div className="d-flex flex-wrap gap-2">
                    {DIFFICULTY_LEVELS.map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        className={`iq-option-card w-auto px-3 ${
                          config.difficulty === diff ? 'selected' : ''
                        }`}
                        onClick={() => setConfig({ ...config, difficulty: diff })}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-md-6">
                  <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-list-ol text-primary" />
                    5. Number of Questions
                  </h6>
                  <div className="d-flex flex-wrap gap-2">
                    {QUESTION_COUNTS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        className={`iq-option-card w-auto px-3 ${
                          config.total_questions === count ? 'selected' : ''
                        }`}
                        onClick={() => setConfig({ ...config, total_questions: count })}
                      >
                        {count} Qs
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="col-lg-4">
            <div className="iq-card p-4 position-sticky" style={{ top: 88 }}>
              <h5 className="fw-bold mb-3">Session Summary</h5>
              <div className="d-flex flex-column gap-3 mb-4 small">
                <div className="d-flex justify-content-between border-bottom pb-2">
                  <span className="iq-muted">Job Role</span>
                  <span className="fw-semibold text-end">{config.job_role}</span>
                </div>
                <div className="d-flex justify-content-between border-bottom pb-2">
                  <span className="iq-muted">Category</span>
                  <span className="fw-semibold text-end">{config.category}</span>
                </div>
                <div className="d-flex justify-content-between border-bottom pb-2">
                  <span className="iq-muted">Experience</span>
                  <span className="fw-semibold">{config.experience_level}</span>
                </div>
                <div className="d-flex justify-content-between border-bottom pb-2">
                  <span className="iq-muted">Difficulty</span>
                  <span className="fw-semibold">{config.difficulty}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="iq-muted">Total Questions</span>
                  <span className="fw-semibold">{config.total_questions} Questions</span>
                </div>
              </div>

              <div className="iq-surface-subtle p-3 mb-4 small iq-muted">
                <i className="bi bi-info-circle me-1 text-primary" />
                You can answer by typing or speaking (Web Speech API). Reference answers stay hidden
                until you submit your response.
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 py-2 fw-semibold"
                disabled={creating}
              >
                {creating ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Generating {config.total_questions} Questions...
                  </>
                ) : (
                  <>
                    <i className="bi bi-play-fill me-1" />
                    Begin AI Interview
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
