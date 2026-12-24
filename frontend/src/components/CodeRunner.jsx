import React, { useEffect, useRef, useState } from 'react';

function runJavaScriptInWorker(code, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const workerSource = `
      const logs = [];
      const format = (val) => {
        try {
          if (typeof val === 'string') return val;
          if (val === undefined) return 'undefined';
          return JSON.stringify(val, null, 2);
        } catch {
          return String(val);
        }
      };
      console.log = (...args) => logs.push({ type: 'log', text: args.map(format).join(' ') });
      console.info = (...args) => logs.push({ type: 'log', text: args.map(format).join(' ') });
      console.warn = (...args) => logs.push({ type: 'warn', text: args.map(format).join(' ') });
      console.error = (...args) => logs.push({ type: 'error', text: args.map(format).join(' ') });
      self.onmessage = (e) => {
        const start = performance.now();
        try {
          const fn = new Function(e.data);
          const ret = fn();
          if (ret !== undefined) {
            logs.push({ type: 'return', text: '=> ' + format(ret) });
          }
          self.postMessage({ ok: true, logs, elapsed: Math.round(performance.now() - start) });
        } catch (err) {
          logs.push({ type: 'error', text: (err && err.stack ? err.message : String(err)) });
          self.postMessage({ ok: false, logs, elapsed: Math.round(performance.now() - start) });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        ok: false,
        elapsed: timeoutMs,
        logs: [{ type: 'error', text: `Execution timed out after ${timeoutMs}ms (check for infinite loop).` }],
      });
    }, timeoutMs);

    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(e.data);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        ok: false,
        elapsed: 0,
        logs: [{ type: 'error', text: err.message || 'Runtime error occurred.' }],
      });
    };

    worker.postMessage(code);
  });
}

export default function CodeRunner({
  language = 'JavaScript',
  code,
  onChange,
  onRunOutput,
  height = 300,
  disabled = false,
  onReset,
}) {
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    setOutput(null);
    setPreviewHtml('');
  }, [language]);

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = textareaRef.current;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = code.substring(0, start) + '  ' + code.substring(end);
      onChange(updated);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const handleRun = async () => {
    if (language === 'HTML & CSS') {
      setPreviewHtml(code);
      setOutput({ ok: true, elapsed: 0, logs: [{ type: 'log', text: 'Live preview rendered below.' }] });
      if (onRunOutput) onRunOutput('Rendered HTML/CSS live preview.');
      return;
    }

    if (language === 'JavaScript') {
      setRunning(true);
      const result = await runJavaScriptInWorker(code, 3000);
      setOutput(result);
      setRunning(false);
      if (onRunOutput) {
        onRunOutput(result.logs.map((l) => l.text).join('\n'));
      }
      return;
    }

    setOutput({
      ok: true,
      elapsed: 0,
      logs: [
        {
          type: 'warn',
          text: `${language} runs on the server compiler or AI evaluator. Click "Check & Score Code" below to simulate execution, check test cases, and score your solution.`,
        },
      ],
    });
  };

  const lineCount = Math.max(1, (code || '').split('\n').length);

  return (
    <div className="border rounded-3 overflow-hidden" style={{ borderColor: 'var(--iq-border)' }}>
      {/* Editor Toolbar */}
      <div
        className="px-3 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom"
        style={{ backgroundColor: 'var(--iq-surface-subtle)', borderColor: 'var(--iq-border)' }}
      >
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-terminal text-primary" />
          <span className="small fw-semibold">Code Editor</span>
          <span className="badge iq-badge-primary rounded-pill px-2 py-1">{language}</span>
          <span className="small iq-muted">{lineCount} lines</span>
        </div>

        <div className="d-flex align-items-center gap-2">
          {onReset && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={onReset}
              disabled={disabled || running}
            >
              <i className="bi bi-arrow-counterclockwise me-1" />
              Reset
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-success px-3 fw-semibold"
            onClick={handleRun}
            disabled={disabled || running || !code.trim()}
          >
            {running ? (
              <>
                <span className="spinner-border spinner-border-sm me-1" />
                Running...
              </>
            ) : (
              <>
                <i className="bi bi-play-fill me-1" />
                {language === 'HTML & CSS' ? 'Run Preview' : 'Run Code'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Textarea */}
      <textarea
        ref={textareaRef}
        className="form-control border-0 rounded-0 font-monospace p-3"
        style={{
          minHeight: height,
          backgroundColor: '#0f172a',
          color: '#e2e8f0',
          fontSize: '0.88rem',
          lineHeight: 1.6,
          resize: 'vertical',
          tabSize: 2,
        }}
        spellCheck={false}
        value={code}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={`Write your ${language} solution here...`}
      />

      {/* Output Console */}
      {output && (
        <div className="border-top p-3" style={{ backgroundColor: '#020617', borderColor: '#1e293b' }}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span
              className={`small fw-semibold ${
                output.ok ? 'text-success' : 'text-danger'
              }`}
            >
              <i
                className={`bi ${output.ok ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-1`}
              />
              Console Output
            </span>
            <span className="small text-secondary font-monospace">{output.elapsed} ms</span>
          </div>
          {output.logs.length === 0 ? (
            <div className="small text-secondary font-monospace">
              (Code executed cleanly with no console.log output)
            </div>
          ) : (
            <div className="d-flex flex-column gap-1 font-monospace small">
              {output.logs.map((entry, idx) => (
                <pre
                  key={idx}
                  className="mb-0"
                  style={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    color:
                      entry.type === 'error'
                        ? '#f87171'
                        : entry.type === 'warn'
                        ? '#fbbf24'
                        : entry.type === 'return'
                        ? '#60a5fa'
                        : '#e2e8f0',
                  }}
                >
                  {entry.text}
                </pre>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HTML/CSS Live Preview */}
      {language === 'HTML & CSS' && previewHtml && (
        <div className="border-top" style={{ borderColor: 'var(--iq-border)' }}>
          <div
            className="px-3 py-2 small fw-semibold border-bottom"
            style={{ backgroundColor: 'var(--iq-surface-subtle)', borderColor: 'var(--iq-border)' }}
          >
            <i className="bi bi-window me-1 text-primary" />
            Live Browser Preview
          </div>
          <iframe
            title="Live HTML Preview"
            sandbox=""
            srcDoc={previewHtml}
            className="w-100 border-0 bg-white"
            style={{ height: 220 }}
          />
        </div>
      )}
    </div>
  );
}
