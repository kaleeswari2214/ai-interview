import React, { useState } from 'react';
import { codingService } from '../services/codingService';
import { useToast } from '../context/ToastContext';
import CodeRunner from '../components/CodeRunner';
import { DIFFICULTY_LEVELS, getErrorMessage, getScoreVariant } from '../services/constants';

const LANGUAGES = ['JavaScript', 'Python', 'Java', 'SQL', 'HTML & CSS'];
const TOPICS = [
  'Arrays & Strings',
  'Functions & Logic',
  'Algorithms & DSA',
  'OOP Concepts',
  'DOM & Web UI',
  'Database Queries',
];

export default function CodingLabPage() {
  const toast = useToast();

  const [config, setConfig] = useState({
    language: 'JavaScript',
    difficulty: 'Beginner',
    topic: 'Arrays & Strings',
  });
  const [task, setTask] = useState(null);
  const [previousTitles, setPreviousTitles] = useState([]);
  const [code, setCode] = useState('');
  const [runtimeOutput, setRuntimeOutput] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [showHints, setShowHints] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    setEvaluation(null);
    setShowHints(false);
    setShowSolution(false);
    setRuntimeOutput('');
    try {
      const res = await codingService.generateTask({
        ...config,
        avoid_titles: previousTitles,
      });
      setTask(res.task);
      setCode(res.task.starter_code || '');
      setPreviousTitles((prev) => [res.task.title, ...prev].slice(0, 20));
      toast.success(`New ${config.language} coding task ready!`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate coding task.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleCheckCode = async () => {
    if (!task) return;
    if (code.trim().length < 5) {
      toast.warning('Please write your code before checking.');
      return;
    }
    setChecking(true);
    try {
      const res = await codingService.evaluateCode({
        task,
        code,
        language: config.language,
        runtime_output: runtimeOutput,
      });
      setEvaluation(res.evaluation);
      toast.success(`Code evaluated! Score: ${res.evaluation.score}/100`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to evaluate your code.'));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="iq-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Coding Lab</h3>
          <p className="iq-muted small mb-0">
            Generate fresh coding tasks, write and run code right in the browser, and get instant AI
            evaluation &amp; solution feedback.
          </p>
        </div>
      </div>

      {/* Task Generator Bar */}
      <div className="iq-card p-3 p-md-4 mb-4">
        <div className="row g-3 align-items-end">
          <div className="col-sm-4 col-lg-3">
            <label className="form-label small fw-medium mb-1">Language</label>
            <select
              className="form-select"
              value={config.language}
              onChange={(e) => setConfig({ ...config, language: e.target.value })}
              disabled={generating}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-4 col-lg-3">
            <label className="form-label small fw-medium mb-1">Difficulty</label>
            <select
              className="form-select"
              value={config.difficulty}
              onChange={(e) => setConfig({ ...config, difficulty: e.target.value })}
              disabled={generating}
            >
              {DIFFICULTY_LEVELS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-4 col-lg-3">
            <label className="form-label small fw-medium mb-1">Topic</label>
            <select
              className="form-select"
              value={config.topic}
              onChange={(e) => setConfig({ ...config, topic: e.target.value })}
              disabled={generating}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3">
            <button
              type="button"
              className="btn btn-primary w-100 fw-semibold"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Generating Task...
                </>
              ) : (
                <>
                  <i className="bi bi-stars me-1" />
                  {task ? 'New Coding Task' : 'Generate Coding Task'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {!task ? (
        <div className="iq-card p-5 text-center">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3 iq-surface-subtle"
            style={{ width: 64, height: 64 }}
          >
            <i className="bi bi-code-square fs-3 text-primary" />
          </div>
          <h5 className="fw-bold mb-2">Ready to Code?</h5>
          <p className="iq-muted small mx-auto mb-3" style={{ maxWidth: 460 }}>
            Select your language, difficulty, and topic above, then click{' '}
            <strong>Generate Coding Task</strong>. JavaScript runs directly inside a sandboxed
            browser runner, and HTML/CSS renders live preview!
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {/* Problem Statement */}
          <div className="col-lg-5">
            <div className="iq-card p-3 p-md-4 h-100">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="badge iq-badge-primary rounded-pill px-2 py-1">
                  {task.language}
                </span>
                <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                  {task.difficulty}
                </span>
                <span className="badge iq-badge-neutral rounded-pill px-2 py-1">{task.topic}</span>
              </div>

              <h5 className="fw-bold mb-3">{task.title}</h5>
              <p className="small iq-answer-text mb-4">{task.description}</p>

              {/* Examples */}
              {Array.isArray(task.examples) && task.examples.length > 0 && (
                <div className="mb-4">
                  <h6 className="small fw-bold text-uppercase iq-muted mb-2">Examples</h6>
                  <div className="d-flex flex-column gap-2">
                    {task.examples.map((ex, idx) => (
                      <div key={idx} className="iq-surface-subtle p-3 small font-monospace">
                        <div>
                          <span className="text-primary fw-semibold">Input:</span> {ex.input}
                        </div>
                        <div>
                          <span className="text-success fw-semibold">Output:</span> {ex.output}
                        </div>
                        {ex.explanation && (
                          <div className="iq-muted font-sans mt-1" style={{ fontFamily: 'var(--iq-font)' }}>
                            {ex.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Constraints */}
              {Array.isArray(task.constraints) && task.constraints.length > 0 && (
                <div className="mb-4">
                  <h6 className="small fw-bold text-uppercase iq-muted mb-2">Constraints</h6>
                  <ul className="small ps-3 mb-0" style={{ lineHeight: 1.65 }}>
                    {task.constraints.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Hints & Solution Buttons */}
              <div className="d-flex flex-wrap gap-2">
                {Array.isArray(task.hints) && task.hints.length > 0 && (
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      showHints ? 'btn-warning' : 'btn-outline-warning'
                    }`}
                    onClick={() => setShowHints((s) => !s)}
                  >
                    <i className="bi bi-lightbulb me-1" />
                    {showHints ? 'Hide Hints' : 'Show Hints'}
                  </button>
                )}
                {task.solution_code && (
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      showSolution ? 'btn-success' : 'btn-outline-success'
                    }`}
                    onClick={() => setShowSolution((s) => !s)}
                  >
                    <i className={`bi ${showSolution ? 'bi-eye-slash' : 'bi-check2-circle'} me-1`} />
                    {showSolution ? 'Hide Solution' : 'Show Solution'}
                  </button>
                )}
              </div>

              {showHints && (
                <div className="iq-surface-subtle p-3 mt-3 small iq-fade-in">
                  <div className="fw-bold mb-1">Hints</div>
                  <ul className="ps-3 mb-0">
                    {task.hints.map((h, idx) => (
                      <li key={idx}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              {showSolution && task.solution_code && (
                <div
                  className="p-3 mt-3 rounded-3 border iq-fade-in"
                  style={{
                    backgroundColor: 'var(--iq-success-soft)',
                    borderColor: 'var(--iq-success)',
                  }}
                >
                  <div className="small fw-bold text-success mb-2">
                    <i className="bi bi-check-circle-fill me-1" />
                    Reference Solution
                  </div>
                  <pre
                    className="mb-0 p-2 rounded-2 font-monospace small"
                    style={{
                      backgroundColor: '#0f172a',
                      color: '#e2e8f0',
                      whiteSpace: 'pre-wrap',
                      overflowX: 'auto',
                    }}
                  >
                    {task.solution_code}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Code Editor + Runner + Evaluation */}
          <div className="col-lg-7">
            <div className="mb-3">
              <CodeRunner
                language={task.language}
                code={code}
                onChange={setCode}
                onRunOutput={setRuntimeOutput}
                onReset={() => {
                  setCode(task.starter_code || '');
                  setRuntimeOutput('');
                }}
                height={330}
                disabled={checking}
              />
            </div>

            <div className="d-flex justify-content-end mb-4">
              <button
                type="button"
                className="btn btn-primary px-4 py-2 fw-semibold"
                onClick={handleCheckCode}
                disabled={checking}
              >
                {checking ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Evaluating Code with AI...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check2-square me-2" />
                    Check &amp; Score Code
                  </>
                )}
              </button>
            </div>

            {/* AI Code Evaluation Result */}
            {evaluation && (
              <div className="iq-card p-3 p-md-4 iq-fade-in">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className={`badge rounded-pill px-3 py-2 fw-semibold ${
                        evaluation.passed ? 'iq-badge-success' : 'iq-badge-danger'
                      }`}
                    >
                      <i
                        className={`bi ${
                          evaluation.passed ? 'bi-check-circle-fill' : 'bi-x-circle-fill'
                        } me-1`}
                      />
                      {evaluation.passed ? 'Task Passed' : 'Needs Fixes'}
                    </span>
                    <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                      Time: {evaluation.time_complexity}
                    </span>
                    <span className="badge iq-badge-neutral rounded-pill px-2 py-1">
                      Space: {evaluation.space_complexity}
                    </span>
                  </div>
                  <div className={`fs-3 fw-bold text-${getScoreVariant(evaluation.score)}`}>
                    {Number(evaluation.score).toFixed(0)}
                    <span className="fs-6 iq-muted fw-normal">/100</span>
                  </div>
                </div>

                {evaluation.simulated_output && (
                  <div className="mb-3">
                    <div className="small fw-semibold iq-muted mb-1">Evaluated Output</div>
                    <pre
                      className="p-2 px-3 rounded-2 font-monospace small mb-0"
                      style={{ backgroundColor: '#0f172a', color: '#e2e8f0', whiteSpace: 'pre-wrap' }}
                    >
                      {evaluation.simulated_output}
                    </pre>
                  </div>
                )}

                <p className="small mb-3">{evaluation.feedback}</p>

                {evaluation.bugs_or_issues?.length > 0 && (
                  <div className="iq-surface-subtle p-3 mb-3 small">
                    <div className="fw-bold text-danger mb-1">Issues / Edge Cases</div>
                    <ul className="ps-3 mb-0">
                      {evaluation.bugs_or_issues.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {evaluation.suggestions?.length > 0 && (
                  <div className="iq-surface-subtle p-3 mb-3 small">
                    <div className="fw-bold text-primary mb-1">Suggestions</div>
                    <ul className="ps-3 mb-0">
                      {evaluation.suggestions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {evaluation.improved_code && (
                  <div>
                    <div className="small fw-semibold iq-muted mb-1">Improved / Optimal Code</div>
                    <pre
                      className="p-3 rounded-2 font-monospace small mb-0"
                      style={{
                        backgroundColor: '#0f172a',
                        color: '#e2e8f0',
                        whiteSpace: 'pre-wrap',
                        overflowX: 'auto',
                      }}
                    >
                      {evaluation.improved_code}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
