import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { interviewService } from '../services/interviewService';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import LoadingSpinner from '../components/LoadingSpinner';
import CodeRunner from '../components/CodeRunner';
import { formatDuration, getErrorMessage } from '../services/constants';

export default function InterviewRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();

  const [interview, setInterview] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [modeMap, setModeMap] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [questionStartSec, setQuestionStartSec] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');
  const [correctAnswers, setCorrectAnswers] = useState({});
  const [visibleCorrectIds, setVisibleCorrectIds] = useState({});
  const [loadingCorrectId, setLoadingCorrectId] = useState(null);
  const lastSavedSecRef = useRef(0);

  const currentQuestion = questions[currentIndex] || null;
  const currentQid = currentQuestion?.id;

  const handleVoiceTranscript = useCallback(
    (chunk) => {
      if (!currentQid) return;
      setDrafts((prev) => ({
        ...prev,
        [currentQid]: prev[currentQid] ? `${prev[currentQid]} ${chunk}` : chunk,
      }));
      setModeMap((prev) => ({
        ...prev,
        [currentQid]: { ...prev[currentQid], voice: true },
      }));
    },
    [currentQid]
  );

  const speech = useSpeechRecognition({ onTranscript: handleVoiceTranscript });

  useEffect(() => {
    if (speech.error) {
      toast.warning(speech.error);
    }
  }, [speech.error, toast]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await interviewService.getInterview(id);
        if (!active) return;
        if (res.interview.status === 'completed') {
          navigate(`/interviews/${id}/report`, { replace: true });
          return;
        }
        const loadedQuestions = res.questions || [];
        setInterview(res.interview);
        setQuestions(loadedQuestions);
        setElapsedSeconds(Number(res.interview.duration_seconds) || 0);
        setQuestionStartSec(Number(res.interview.duration_seconds) || 0);
        lastSavedSecRef.current = Number(res.interview.duration_seconds) || 0;

        // Pre-populate drafts map from saved DB answers
        const initialDrafts = {};
        loadedQuestions.forEach((q) => {
          if (q.answer?.answer_text) {
            initialDrafts[q.id] = q.answer.answer_text;
          }
        });
        setDrafts(initialDrafts);

        const firstUnanswered = loadedQuestions.findIndex((q) => !q.answer);
        setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load interview session.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, navigate]);

  // Interview timer
  useEffect(() => {
    if (!interview || interview.status !== 'in_progress') return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [interview]);

  // Periodically save timer progress to MySQL
  useEffect(() => {
    if (!interview || elapsedSeconds - lastSavedSecRef.current < 15) return;
    lastSavedSecRef.current = elapsedSeconds;
    interviewService
      .updateProgress(id, {
        duration_seconds: elapsedSeconds,
        current_question_index: currentIndex + 1,
      })
      .catch(() => {});
  }, [elapsedSeconds, id, interview, currentIndex]);

  const answerText = currentQid ? drafts[currentQid] || '' : '';
  const savedAnswerCount = questions.filter((q) => Boolean(q.answer?.answer_text?.trim())).length;
  const totalQuestions = questions.length || interview?.total_questions || 1;
  const progressPct = Math.round((savedAnswerCount / totalQuestions) * 100);
  const allSaved = savedAnswerCount >= totalQuestions && totalQuestions > 0;

  const isQuestionAnswered = (q) => Boolean(q?.answer?.answer_text?.trim());
  const isQuestionDirty = (q) => {
    if (!q) return false;
    const draft = (drafts[q.id] || '').trim();
    const saved = (q.answer?.answer_text || '').trim();
    return draft !== saved && draft.length > 0;
  };

  const goToIndex = (idx) => {
    if (idx < 0 || idx >= questions.length) return;
    if (speech.isListening) speech.stop();
    setCurrentIndex(idx);
    setQuestionStartSec(elapsedSeconds);
  };

  const handleToggleCorrectAnswer = async (question) => {
    if (!question) return;
    const qid = question.id;

    if (visibleCorrectIds[qid]) {
      setVisibleCorrectIds((prev) => ({ ...prev, [qid]: false }));
      return;
    }

    if (correctAnswers[qid]) {
      setVisibleCorrectIds((prev) => ({ ...prev, [qid]: true }));
      return;
    }

    setLoadingCorrectId(qid);
    try {
      const res = await interviewService.getCorrectAnswer(id, qid);
      setCorrectAnswers((prev) => ({ ...prev, [qid]: res.correct_answer }));
      setVisibleCorrectIds((prev) => ({ ...prev, [qid]: true }));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to load correct answer.'));
    } finally {
      setLoadingCorrectId(null);
    }
  };

  const saveAnswerForQuestion = async (question, textToSave) => {
    const trimmed = String(textToSave || '').trim();
    if (trimmed.length < 3) {
      toast.warning('Please type or speak your answer before saving.');
      return null;
    }
    const flags = modeMap[question.id] || {};
    const inputMode = flags.voice && flags.text ? 'mixed' : flags.voice ? 'voice' : 'text';
    const timeSpent = Math.max(1, elapsedSeconds - questionStartSec);

    const res = await interviewService.submitAnswer(id, question.id, {
      answer_text: trimmed,
      input_mode: inputMode,
      time_spent_seconds: timeSpent,
      duration_seconds: elapsedSeconds,
    });

    setQuestions((prev) =>
      prev.map((q) => (q.id === question.id ? { ...q, answer: res.answer } : q))
    );
    return res.answer;
  };

  const handleSaveAndNext = async () => {
    if (!currentQuestion) return;
    if (speech.isListening) speech.stop();
    setSaving(true);
    try {
      const saved = await saveAnswerForQuestion(currentQuestion, answerText);
      if (!saved) return;

      toast.success(`Question ${currentQuestion.question_number} answer saved!`);
      if (currentIndex < questions.length - 1) {
        goToIndex(currentIndex + 1);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save your answer.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitAllAndEvaluate = async () => {
    if (speech.isListening) speech.stop();

    // Save any unsaved typed drafts across all questions first
    const dirtyQuestions = questions.filter((q) => {
      const draft = (drafts[q.id] || '').trim();
      const saved = (q.answer?.answer_text || '').trim();
      return draft.length >= 3 && draft !== saved;
    });

    const totalReady = new Set([
      ...questions.filter(isQuestionAnswered).map((q) => q.id),
      ...dirtyQuestions.map((q) => q.id),
    ]).size;

    if (totalReady === 0) {
      toast.warning('Please answer at least one question before submitting.');
      return;
    }

    const ok = await confirm({
      title:
        totalReady >= totalQuestions
          ? 'Submit All Answers & View Marks?'
          : 'Finish Interview Early?',
      message:
        totalReady >= totalQuestions
          ? `All ${totalQuestions} answers will be evaluated together by AI and your final marks & report will be displayed.`
          : `You have answered ${totalReady} of ${totalQuestions} questions. Submitting now will evaluate your answered questions and show your total marks.`,
      confirmLabel: 'Submit & View Marks',
      variant: totalReady >= totalQuestions ? 'primary' : 'danger',
    });
    if (!ok) return;

    setCompleting(true);
    try {
      for (const dq of dirtyQuestions) {
        await saveAnswerForQuestion(dq, drafts[dq]);
      }
      await interviewService.completeInterview(id, { duration_seconds: elapsedSeconds });
      toast.success('All answers evaluated! Here are your marks & full report.');
      navigate(`/interviews/${id}/report`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to evaluate answers. Please try again.'));
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading interview room..." fullHeight />;

  if (error || !interview) {
    return (
      <div className="alert alert-danger">
        <i className="bi bi-exclamation-triangle-fill me-2" />
        {error || 'Interview not found.'}
      </div>
    );
  }

  return (
    <div className="iq-fade-in">
      {/* Top Session Bar */}
      <div className="iq-card p-3 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <h5 className="fw-bold mb-0">{interview.job_role}</h5>
              <span className="badge iq-badge-primary rounded-pill px-2 py-1">
                {interview.category}
              </span>
              <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                {interview.difficulty}
              </span>
            </div>
            <div className="small iq-muted">
              Experience: {interview.experience_level} · Saved {savedAnswerCount} of{' '}
              {totalQuestions} answers · Marks calculated after submitting all questions
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <div className="iq-surface-subtle px-3 py-2 d-flex align-items-center gap-2 fw-semibold">
              <i className="bi bi-stopwatch text-primary" />
              <span className="font-monospace">{formatDuration(elapsedSeconds)}</span>
            </div>
            <button
              type="button"
              className={`btn btn-sm px-3 fw-semibold ${
                allSaved ? 'btn-success' : 'btn-outline-danger'
              }`}
              onClick={handleSubmitAllAndEvaluate}
              disabled={completing || saving}
            >
              {completing ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" />
                  Calculating Marks...
                </>
              ) : (
                <>
                  <i className={`bi ${allSaved ? 'bi-check2-all' : 'bi-flag'} me-1`} />
                  {allSaved ? 'Submit All & See Marks' : 'Finish & See Marks'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="d-flex justify-content-between small iq-muted mb-1">
            <span>
              Question {currentQuestion?.question_number ?? currentIndex + 1} of {totalQuestions}
            </span>
            <span>{progressPct}% saved</span>
          </div>
          <div className="progress" style={{ height: 7, borderRadius: 99 }}>
            <div
              className="progress-bar bg-primary"
              role="progressbar"
              style={{ width: `${progressPct}%`, borderRadius: 99, transition: 'width 0.35s ease' }}
            />
          </div>
        </div>

        {/* Clickable Question Pills (1, 2, 3, 4, 5...) */}
        <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
          {questions.map((q, i) => {
            const isCurrent = i === currentIndex;
            const answered = isQuestionAnswered(q);
            const dirty = isQuestionDirty(q);
            return (
              <button
                key={q.id}
                type="button"
                className={`iq-q-pill ${isCurrent ? 'current' : answered ? 'answered' : ''}`}
                disabled={completing || saving}
                onClick={() => goToIndex(i)}
                title={
                  answered
                    ? `Question ${q.question_number} (Saved — click to view/edit)`
                    : dirty
                    ? `Question ${q.question_number} (Draft — click to continue)`
                    : `Go to Question ${q.question_number}`
                }
              >
                {q.question_number}
              </button>
            );
          })}
          <span className="small iq-muted ms-2">
            Click any number to jump directly to that question
          </span>
        </div>
      </div>

      {/* Completing Overlay Banner */}
      {completing && (
        <div className="alert alert-primary d-flex align-items-center gap-3 mb-4">
          <div className="spinner-border spinner-border-sm text-primary flex-shrink-0" />
          <div className="small fw-medium">
            Evaluating all your submitted answers with AI and generating your total marks &amp;
            detailed report. Please wait a few seconds...
          </div>
        </div>
      )}

      {/* Active Question Card */}
      {currentQuestion && (
        <div className="iq-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <span className="badge bg-primary rounded-pill px-3 py-1">
                Question {currentQuestion.question_number}
              </span>
              {currentQuestion.topic_tag && (
                <span className="badge iq-badge-neutral rounded-pill px-3 py-1">
                  {currentQuestion.topic_tag}
                </span>
              )}
              {isQuestionAnswered(currentQuestion) && (
                <span className="badge iq-badge-success rounded-pill px-3 py-1">
                  <i className="bi bi-check-circle me-1" />
                  Answer Saved
                </span>
              )}
            </div>

            <button
              type="button"
              className={`btn btn-sm ${
                visibleCorrectIds[currentQuestion.id]
                  ? 'btn-success'
                  : 'btn-outline-success'
              }`}
              onClick={() => handleToggleCorrectAnswer(currentQuestion)}
              disabled={loadingCorrectId === currentQuestion.id || completing}
            >
              {loadingCorrectId === currentQuestion.id ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" />
                  Loading Answer...
                </>
              ) : (
                <>
                  <i
                    className={`bi ${
                      visibleCorrectIds[currentQuestion.id] ? 'bi-eye-slash' : 'bi-lightbulb-fill'
                    } me-1`}
                  />
                  {visibleCorrectIds[currentQuestion.id]
                    ? 'Hide Correct Answer'
                    : 'Show Correct Answer'}
                </>
              )}
            </button>
          </div>

          <h5 className="fw-semibold lh-base mb-3">{currentQuestion.question_text}</h5>

          {/* Correct Answer Box (shown when user clicks Show Correct Answer) */}
          {visibleCorrectIds[currentQuestion.id] && correctAnswers[currentQuestion.id] && (
            <div
              className="p-3 mb-4 rounded-3 border iq-fade-in"
              style={{
                backgroundColor: 'var(--iq-success-soft)',
                borderColor: 'var(--iq-success)',
              }}
            >
              <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                <span className="small fw-bold text-success">
                  <i className="bi bi-check-circle-fill me-1" />
                  Correct Answer (Q{currentQuestion.question_number})
                </span>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  aria-label="Hide correct answer"
                  onClick={() =>
                    setVisibleCorrectIds((prev) => ({ ...prev, [currentQuestion.id]: false }))
                  }
                />
              </div>
              <p className="mb-0 small iq-answer-text">{correctAnswers[currentQuestion.id]}</p>
            </div>
          )}

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <label htmlFor="answerInput" className="form-label small fw-semibold mb-0">
              {interview.category === 'Coding Interview' ? 'Your Code / Answer' : 'Your Answer'}
            </label>
            <div className="d-flex align-items-center gap-2">
              {speech.isSupported ? (
                <button
                  type="button"
                  className={`btn btn-sm ${
                    speech.isListening
                      ? 'btn-danger iq-recording-pulse'
                      : 'btn-outline-primary'
                  }`}
                  onClick={speech.toggle}
                  disabled={saving || completing}
                >
                  <i
                    className={`bi ${
                      speech.isListening ? 'bi-stop-circle-fill' : 'bi-mic-fill'
                    } me-1`}
                  />
                  {speech.isListening ? 'Stop Recording' : 'Voice Answer'}
                </button>
              ) : (
                <span className="small iq-muted">
                  <i className="bi bi-mic-mute me-1" />
                  Voice input unavailable in this browser
                </span>
              )}
            </div>
          </div>

          {interview.category === 'Coding Interview' ? (
            <div className="mb-2">
              <CodeRunner
                language="JavaScript"
                code={answerText}
                onChange={(val) => {
                  setDrafts((prev) => ({ ...prev, [currentQuestion.id]: val }));
                  setModeMap((prev) => ({
                    ...prev,
                    [currentQuestion.id]: { ...prev[currentQuestion.id], text: true },
                  }));
                }}
                height={260}
                disabled={saving || completing}
              />
            </div>
          ) : (
            <textarea
              id="answerInput"
              className="form-control mb-2"
              rows={7}
              placeholder="Type your answer here, or click Voice Answer to speak..."
              value={answerText}
              onChange={(e) => {
                const val = e.target.value;
                setDrafts((prev) => ({ ...prev, [currentQuestion.id]: val }));
                setModeMap((prev) => ({
                  ...prev,
                  [currentQuestion.id]: { ...prev[currentQuestion.id], text: true },
                }));
              }}
              disabled={saving || completing}
            />
          )}

          {speech.interimText && (
            <div className="small iq-muted fst-italic mb-2">
              <i className="bi bi-soundwave me-1 text-danger" />
              Listening: {speech.interimText}
            </div>
          )}

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
            <div className="small iq-muted">
              {answerText.trim().split(/\s+/).filter(Boolean).length} words · You can edit any
              answer before clicking Submit All &amp; See Marks.
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={currentIndex === 0 || saving || completing}
                onClick={() => goToIndex(currentIndex - 1)}
              >
                <i className="bi bi-arrow-left me-1" />
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    disabled={saving || completing}
                    onClick={() => goToIndex(currentIndex + 1)}
                  >
                    Skip / Next
                    <i className="bi bi-arrow-right ms-1" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary px-4 fw-semibold"
                    onClick={handleSaveAndNext}
                    disabled={saving || completing}
                  >
                    {saving ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-save me-1" />
                        Save &amp; Next
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-primary px-3"
                    onClick={handleSaveAndNext}
                    disabled={saving || completing}
                  >
                    {saving ? 'Saving...' : 'Save Answer'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-success px-4 fw-semibold"
                    onClick={handleSubmitAllAndEvaluate}
                    disabled={saving || completing}
                  >
                    {completing ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Evaluating All...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check2-all me-1" />
                        Submit All &amp; See Marks
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* All Questions Overview in ONE Place */}
      <div className="iq-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h6 className="fw-bold mb-0">All Questions ({totalQuestions})</h6>
            <div className="small iq-muted">
              Click any question below to jump to it and view or edit your answer
            </div>
          </div>
          <span className="badge iq-badge-primary rounded-pill px-3 py-2">
            {savedAnswerCount} / {totalQuestions} Saved
          </span>
        </div>

        <div className="d-flex flex-column gap-2">
          {questions.map((q, i) => {
            const isCurrent = i === currentIndex;
            const answered = isQuestionAnswered(q);
            const isShowingCorrect = Boolean(visibleCorrectIds[q.id] && correctAnswers[q.id]);
            return (
              <div
                key={q.id}
                className={`p-3 rounded-3 border ${isCurrent ? 'border-primary' : ''}`}
                style={{
                  backgroundColor: isCurrent ? 'var(--iq-primary-soft)' : 'var(--iq-surface-subtle)',
                  color: 'var(--iq-text)',
                }}
              >
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
                  <button
                    type="button"
                    className="btn p-0 text-start border-0 bg-transparent flex-grow-1 min-w-0"
                    style={{ color: 'var(--iq-text)' }}
                    onClick={() => goToIndex(i)}
                    disabled={completing || saving}
                  >
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span
                        className={`badge ${isCurrent ? 'bg-primary' : 'bg-secondary'} rounded-pill`}
                      >
                        Q{q.question_number}
                      </span>
                      {q.topic_tag && <span className="small iq-muted">{q.topic_tag}</span>}
                      <span
                        className={`badge rounded-pill px-2 py-1 ${
                          answered ? 'iq-badge-success' : 'iq-badge-neutral'
                        }`}
                      >
                        {answered ? 'Saved' : 'Not answered'}
                      </span>
                    </div>
                    <div className="small fw-semibold">{q.question_text}</div>
                    {answered && (
                      <div className="small iq-muted text-truncate mt-1">
                        Your answer: {q.answer.answer_text}
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    className={`btn btn-sm flex-shrink-0 ${
                      isShowingCorrect ? 'btn-success' : 'btn-outline-success'
                    }`}
                    onClick={() => handleToggleCorrectAnswer(q)}
                    disabled={loadingCorrectId === q.id || completing}
                  >
                    {loadingCorrectId === q.id ? (
                      <span className="spinner-border spinner-border-sm" />
                    ) : (
                      <>
                        <i
                          className={`bi ${
                            isShowingCorrect ? 'bi-eye-slash' : 'bi-lightbulb-fill'
                          } me-1`}
                        />
                        {isShowingCorrect ? 'Hide Answer' : 'Correct Answer'}
                      </>
                    )}
                  </button>
                </div>

                {isShowingCorrect && (
                  <div
                    className="p-2 px-3 mt-2 rounded-2 border iq-fade-in"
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
        </div>
      </div>
    </div>
  );
}
