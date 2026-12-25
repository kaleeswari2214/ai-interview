const { spawn } = require('child_process');
const path = require('path');

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function launch(label, cwd, colorCode) {
  const proc = spawn(npmCmd, ['run', 'dev'], {
    cwd,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const prefix = `\x1b[${colorCode}m[${label}]\x1b[0m `;
  proc.stdout.on('data', (chunk) => {
    chunk
      .toString()
      .split(/\r?\n/)
      .filter(Boolean)
      .forEach((line) => console.log(prefix + line));
  });
  proc.stderr.on('data', (chunk) => {
    chunk
      .toString()
      .split(/\r?\n/)
      .filter(Boolean)
      .forEach((line) => console.error(prefix + line));
  });

  proc.on('exit', (code) => {
    console.log(`${prefix}exited with code ${code}`);
  });

  return proc;
}

const backend = launch('BACKEND', path.join(__dirname, 'backend'), '36');
const frontend = launch('FRONTEND', path.join(__dirname, 'frontend'), '32');

console.log('Starting IntervIQ AI Backend (5000) & Frontend (5173)...');
console.log('Open http://localhost:5173 in your browser. Press Ctrl+C to stop both.\n');

function shutdown() {
  try {
    backend.kill();
  } catch {}
  try {
    frontend.kill();
  } catch {}
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
