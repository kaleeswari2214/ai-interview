// Browser-local preview store used ONLY on remote static deployments (e.g., Vercel)
// when no Cloud MySQL database is configured yet. Localhost always uses real MySQL.

const KEYS = {
  users: 'interviq_preview_users',
  interviews: 'interviq_preview_interviews',
  mode: 'interviq_demo_mode',
  token: 'interviq_token',
  currentUser: 'interviq_user',
};

const isBrowser = typeof window !== 'undefined';

export function isRemoteHost() {
  if (!isBrowser) return false;
  const host = window.location.hostname;
  return host !== 'localhost' && host !== '127.0.0.1' && host !== '::1';
}

export function isDemoModeActive() {
  return isBrowser && isRemoteHost() && localStorage.getItem(KEYS.mode) === 'true';
}

export function enableDemoMode() {
  if (isBrowser) localStorage.setItem(KEYS.mode, 'true');
}

export function disableDemoMode() {
  if (isBrowser) localStorage.removeItem(KEYS.mode);
}

export function shouldFallbackToDemo(error) {
  if (!isRemoteHost()) return false;
  const status = error?.response?.status;
  const msg = String(error?.response?.data?.message || '').toLowerCase();
  return (
    status === 405 ||
    (status === 503 && (msg.includes('database') || msg.includes('mysql') || msg.includes('ai api')))
  );
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function hashPassword(password) {
  const data = new TextEncoder().encode(`interviq_preview:${password}`);
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(password);
}

function sanitizeUser(u) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    role: u.role || 'user',
    job_title: u.job_title || '',
    bio: u.bio || '',
    is_active: u.is_active !== false,
    created_at: u.created_at,
  };
}

function getCurrentDemoUser() {
  const saved = readJson(KEYS.currentUser, null);
  if (!saved) return null;
  const users = readJson(KEYS.users, []);
  return users.find((u) => u.id === saved.id) || saved;
}

const QUESTION_LIBRARY = [
  {
    topic_tag: 'Core Fundamentals',
    question_text: 'Walk me through the core responsibilities and architecture of a modern {role} application.',
    correct_answer:
      'Explain separation of concerns (UI, business logic, data layer), clear state/API contracts, error handling, security basics, and how each layer communicates cleanly.',
  },
  {
    topic_tag: 'Problem Solving',
    question_text: 'How do you debug a performance bottleneck in a {category} project?',
    correct_answer:
      'Measure first using profiling tools and logs, isolate the slow layer (rendering, network, or database query), apply targeted optimizations (memoization, indexing, caching), and verify improvements with metrics.',
  },
  {
    topic_tag: 'State & Data Flow',
    question_text: 'How do you manage state and data consistency reliably in a {role} project?',
    correct_answer:
      'Keep a single source of truth, lift state only as high as needed, validate inputs at boundaries, handle loading/error states explicitly, and keep mutations predictable.',
  },
  {
    topic_tag: 'Security & Validation',
    question_text: 'What key security practices do you apply when handling authentication and user inputs?',
    correct_answer:
      'Hash passwords with bcrypt, use signed expiring JWTs, enforce role-based access control server-side, parameterize SQL queries, validate inputs on both client and server, and keep API keys in environment variables.',
  },
  {
    topic_tag: 'Testing & Quality',
    question_text: 'How do you ensure code quality and maintainability when working on a {difficulty} task?',
    correct_answer:
      'Write modular, readable functions, handle edge cases early, follow consistent naming conventions, review diffs carefully, and verify behavior with automated tests and build checks.',
  },
  {
    topic_tag: 'API Design',
    question_text: 'How would you design clean, RESTful endpoints for a real-world {role} feature?',
    correct_answer:
      'Use resource-based nouns, proper HTTP methods (GET/POST/PUT/PATCH/DELETE), accurate status codes (200/201/400/401/403/404/409/500), consistent JSON error shapes, and pagination for list endpoints.',
  },
  {
    topic_tag: 'Collaboration & HR',
    question_text: 'Describe a technical challenge you faced and how you solved it step by step.',
    correct_answer:
      'Use the STAR method: briefly explain the Situation and Task, detail the specific Actions you took (debugging, researching, collaborating), and end with the measurable Result and lesson learned.',
  },
  {
    topic_tag: 'Scalability',
    question_text: 'What changes would you consider if traffic to your {category} application grew 10x?',
    correct_answer:
      'Introduce indexing and query tuning, add caching (Redis/HTTP caching), paginate large queries, optimize bundle/asset delivery, add rate limiting, and monitor errors and latency continuously.',
  },
  {
    topic_tag: 'Edge Cases',
    question_text: 'How do you handle network failures, slow APIs, and unexpected empty responses in the UI?',
    correct_answer:
      'Show loading indicators, disable duplicate submits, apply request timeouts and retries where safe, display clear user-friendly error messages, and render clean empty states with next actions.',
  },
  {
    topic_tag: 'Databases',
    question_text: 'Why are foreign keys, unique constraints, and indexes important in relational schema design?',
    correct_answer:
      'Foreign keys enforce referential integrity across tables, unique constraints prevent duplicate records (such as emails), and indexes dramatically speed up frequent lookups, joins, and filters.',
  },
  {
    topic_tag: 'React & UI',
    question_text: 'When would you choose component reuse, custom hooks, or context in a React application?',
    correct_answer:
      'Reuse components for shared UI patterns, extract custom hooks for reusable stateful logic (like speech recognition or data fetching), and use context for app-wide concerns like auth, theme, and toasts.',
  },
  {
    topic_tag: 'Event Handling',
    question_text: 'Explain event bubbling and event delegation with a practical example.',
    correct_answer:
      'Events bubble from the target element up through ancestors. Event delegation attaches one listener to a parent container and checks event.target to handle dynamic child items with less memory overhead.',
  },
];

function computeReadiness(pct) {
  if (pct >= 85) return 'Strong Hire Ready';
  if (pct >= 70) return 'Interview Ready';
  if (pct >= 50) return 'Developing';
  return 'Needs Preparation';
}

function buildEvaluation(question, answerText) {
  const words = String(answerText || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const wc = words.length;
  const uniqueRatio = wc > 0 ? new Set(words.map((w) => w.toLowerCase())).size / wc : 0;

  let base = 15;
  if (wc >= 8) base = 42;
  if (wc >= 18) base = 62;
  if (wc >= 32) base = 76;
  if (wc >= 50) base = 85;
  if (uniqueRatio < 0.45) base = Math.min(base, 20);

  const overall = Math.max(0, Math.min(100, Math.round(base)));
  const tech = Math.max(0, Math.min(100, overall - 3));
  const rel = Math.max(0, Math.min(100, overall + 2));
  const clarity = Math.max(0, Math.min(100, overall + 1));

  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    overall_score: overall,
    technical_knowledge_score: tech,
    answer_relevance_score: rel,
    clarity_score: clarity,
    correctness_feedback:
      wc >= 18
        ? 'Preview Mode check: Your response addresses the question with reasonable detail. Compare with the reference answer below for key terms.'
        : 'Preview Mode check: Your response is brief. Expand with specific concepts, steps, and a short example.',
    technical_accuracy_feedback:
      'Connect a Cloud MySQL database and GEMINI_API_KEY on Vercel to unlock full AI technical accuracy grading.',
    communication_feedback:
      wc >= 18
        ? `Clear length (${wc} words). Structure your points with a concise intro, core concept, and real example.`
        : `Very short response (${wc} words). Aim for 2–4 clear sentences explaining what, why, and an example.`,
    what_you_did_well: [
      `Submitted a response (${wc} words).`,
      ...(wc >= 18 ? ['Provided enough context to communicate your approach.'] : []),
    ],
    what_you_missed: [
      ...(wc < 25 ? ['Include more concrete technical details and an example.'] : []),
      'Compare key trade-offs mentioned in the sample improved answer.',
    ],
    areas_to_improve: [
      'Practice structuring answers using Definition → Why it matters → Example.',
      'Enable live AI grading via GEMINI_API_KEY for rubric-level feedback.',
    ],
    improved_answer: question.correct_answer,
    recommended_topics: [question.topic_tag || 'Core Concepts'],
    ai_provider: 'preview',
    ai_model: 'browser-preview',
  };
}

const CODING_TASKS = [
  {
    title: 'Reverse Each Word in a Sentence',
    language: 'JavaScript',
    difficulty: 'Beginner',
    topic: 'Arrays & Strings',
    description:
      'Write a function `reverseWords(sentence)` that reverses the characters of each word while keeping the word order unchanged.',
    examples: [
      { input: '"hello world"', output: '"olleh dlrow"', explanation: 'Each word is reversed in place.' },
      { input: '"IntervIQ AI"', output: '"QIvretnI IA"', explanation: 'Spaces remain between words.' },
    ],
    constraints: ['Preserve single spaces between words', 'Handle empty strings cleanly'],
    starter_code: `function reverseWords(sentence) {\n  // TODO: Reverse characters inside each word\n  return sentence;\n}\n\nconsole.log(reverseWords("hello world"));\nconsole.log(reverseWords("IntervIQ AI"));`,
    hints: ['Split the sentence by space', 'Reverse each word using split("").reverse().join("")'],
    solution_code: `function reverseWords(sentence) {\n  if (!sentence) return "";\n  return sentence\n    .split(" ")\n    .map((word) => word.split("").reverse().join(""))\n    .join(" ");\n}\n\nconsole.log(reverseWords("hello world"));\nconsole.log(reverseWords("IntervIQ AI"));`,
  },
  {
    title: 'Find the First Non-Repeating Character',
    language: 'JavaScript',
    difficulty: 'Intermediate',
    topic: 'Arrays & Strings',
    description:
      'Write a function `firstUniqueChar(str)` that returns the first character appearing only once in the string, or `null` if none exists.',
    examples: [
      { input: '"swiss"', output: '"w"', explanation: 's repeats; w is the first unique char.' },
      { input: '"aabb"', output: 'null', explanation: 'All characters repeat.' },
    ],
    constraints: ['Target O(n) time complexity', 'Case-sensitive check'],
    starter_code: `function firstUniqueChar(str) {\n  // TODO: Find the first character with frequency 1\n  return null;\n}\n\nconsole.log(firstUniqueChar("swiss"));\nconsole.log(firstUniqueChar("aabb"));`,
    hints: ['Build a character frequency map in pass 1', 'Scan the string in pass 2 for count === 1'],
    solution_code: `function firstUniqueChar(str) {\n  const counts = {};\n  for (const ch of str) counts[ch] = (counts[ch] || 0) + 1;\n  for (const ch of str) {\n    if (counts[ch] === 1) return ch;\n  }\n  return null;\n}\n\nconsole.log(firstUniqueChar("swiss"));\nconsole.log(firstUniqueChar("aabb"));`,
  },
  {
    title: 'Responsive Profile Card Component',
    language: 'HTML & CSS',
    difficulty: 'Beginner',
    topic: 'DOM & Web UI',
    description: 'Create a clean, centered profile card with a name, role title, short bio, and action button.',
    examples: [{ input: 'HTML + CSS', output: 'Centered styled card', explanation: 'Renders directly in preview pane.' }],
    constraints: ['Use Flexbox or Grid for centering', 'Include hover styling on the button'],
    starter_code: `<style>\n  body { font-family: sans-serif; display: flex; justify-content: center; padding: 24px; background: #f1f5f9; }\n  .card { background: #fff; padding: 20px 24px; border-radius: 12px; width: 280px; border: 1px solid #e2e8f0; }\n  button { background: #2563eb; color: #fff; border: 0; padding: 8px 16px; border-radius: 8px; cursor: pointer; }\n</style>\n<div class="card">\n  <h3>Your Name</h3>\n  <p>Frontend Developer</p>\n  <button>Connect</button>\n</div>`,
    hints: ['Add a box-shadow and subtle hover effect', 'Use gap or margin for clean spacing'],
    solution_code: `<style>\n  body { font-family: Inter, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 180px; background: #f8fafc; margin: 0; }\n  .card { background: #fff; padding: 24px; border-radius: 14px; width: 300px; border: 1px solid #e2e8f0; box-shadow: 0 8px 24px -10px rgba(15,23,42,.15); text-align: center; }\n  .role { color: #2563eb; font-weight: 600; font-size: 14px; margin: 4px 0 12px; }\n  button { background: #2563eb; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; }\n  button:hover { background: #1d4ed8; }\n</style>\n<div class="card">\n  <h3 style="margin:0;">Alex Rivera</h3>\n  <div class="role">Frontend Developer</div>\n  <p style="color:#64748b;font-size:13px;">Building accessible React apps.</p>\n  <button>View Portfolio</button>\n</div>`,
  },
];

export const demoStore = {
  async register({ full_name, email, password, job_title }) {
    enableDemoMode();
    const users = readJson(KEYS.users, []);
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (users.some((u) => u.email === cleanEmail)) {
      const err = new Error('An account with this email already exists in this browser.');
      err.response = { status: 409, data: { message: err.message } };
      throw err;
    }
    const user = {
      id: Date.now(),
      full_name: String(full_name || '').trim(),
      email: cleanEmail,
      password_hash: await hashPassword(password),
      role: 'user',
      job_title: String(job_title || '').trim(),
      bio: '',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    writeJson(KEYS.users, users);
    const token = `preview_${user.id}_${Date.now()}`;
    return {
      message: 'Account created in Preview Mode (browser storage).',
      token,
      user: sanitizeUser(user),
      preview: true,
    };
  },

  async login({ email, password }) {
    enableDemoMode();
    const users = readJson(KEYS.users, []);
    const cleanEmail = String(email || '').trim().toLowerCase();
    const hash = await hashPassword(password);
    const user = users.find((u) => u.email === cleanEmail);
    if (!user || user.password_hash !== hash) {
      const err = new Error(
        'Invalid email or password. (In Preview Mode, create an account on this browser first.)'
      );
      err.response = { status: 401, data: { message: err.message } };
      throw err;
    }
    const token = `preview_${user.id}_${Date.now()}`;
    return {
      message: 'Signed in (Preview Mode).',
      token,
      user: sanitizeUser(user),
      preview: true,
    };
  },

  async logout() {
    disableDemoMode();
    return { message: 'Logged out successfully.' };
  },

  async forgotPassword(email) {
    return {
      message: 'Preview Mode: Please create a new account or contact the site owner once Cloud MySQL is connected.',
    };
  },

  async resetPassword() {
    return { message: 'Preview Mode: Password reset requires Cloud MySQL connection.' };
  },

  async getMe() {
    const user = getCurrentDemoUser();
    if (!user) {
      const err = new Error('Please log in.');
      err.response = { status: 401, data: { message: err.message } };
      throw err;
    }
    return { user: sanitizeUser(user) };
  },

  async updateProfile(payload) {
    const users = readJson(KEYS.users, []);
    const current = getCurrentDemoUser();
    const updatedUsers = users.map((u) =>
      u.id === current?.id
        ? { ...u, full_name: payload.full_name, job_title: payload.job_title, bio: payload.bio }
        : u
    );
    writeJson(KEYS.users, updatedUsers);
    const updated = updatedUsers.find((u) => u.id === current?.id) || current;
    return { message: 'Profile updated (Preview Mode).', user: sanitizeUser(updated) };
  },

  async changePassword({ current_password, new_password }) {
    const users = readJson(KEYS.users, []);
    const current = getCurrentDemoUser();
    const idx = users.findIndex((u) => u.id === current?.id);
    if (idx === -1) throw new Error('User not found.');
    const curHash = await hashPassword(current_password);
    if (users[idx].password_hash !== curHash) {
      const err = new Error('Current password is incorrect.');
      err.response = { status: 400, data: { message: err.message } };
      throw err;
    }
    users[idx].password_hash = await hashPassword(new_password);
    writeJson(KEYS.users, users);
    return { message: 'Password updated (Preview Mode).' };
  },

  async getDashboardStats() {
    const user = getCurrentDemoUser();
    const all = readJson(KEYS.interviews, []).filter((i) => i.user_id === user?.id);
    const completed = all.filter((i) => i.status === 'completed' && i.final_score !== null);
    const avg = completed.length
      ? completed.reduce((s, i) => s + Number(i.final_score), 0) / completed.length
      : 0;
    const best = completed.length
      ? completed.reduce((a, b) => (Number(a.final_score) >= Number(b.final_score) ? a : b))
      : null;

    const catMap = {};
    completed.forEach((i) => {
      if (!catMap[i.category]) catMap[i.category] = [];
      catMap[i.category].push(Number(i.final_score));
    });

    return {
      stats: {
        totalInterviews: all.length,
        completedInterviews: completed.length,
        inProgressInterviews: all.length - completed.length,
        averageScore: avg,
        bestPerformance: best ? Number(best.final_score) : null,
        bestRole: best ? best.job_role : null,
      },
      scoreTrend: completed
        .slice(-15)
        .map((i) => ({ id: i.id, score: Number(i.final_score), date: i.completed_at || i.created_at })),
      categoryBreakdown: Object.entries(catMap).map(([category, scores]) => ({
        category,
        count: scores.length,
        avg_score: scores.reduce((a, b) => a + b, 0) / scores.length,
      })),
      recentHistory: all.slice().reverse().slice(0, 6),
    };
  },

  async createInterview(config) {
    const user = getCurrentDemoUser();
    const count = Number(config.total_questions) || 5;
    const id = Date.now();
    const shuffled = [...QUESTION_LIBRARY].sort(() => Math.random() - 0.5);
    const picked = [];
    for (let i = 0; i < count; i++) {
      const tpl = shuffled[i % shuffled.length];
      picked.push({
        id: id + i + 1,
        interview_id: id,
        question_number: i + 1,
        question_text: tpl.question_text
          .replace('{role}', config.job_role)
          .replace('{category}', config.category)
          .replace('{difficulty}', config.difficulty),
        question_type: 'initial',
        topic_tag: tpl.topic_tag,
        correct_answer: tpl.correct_answer,
        answer: null,
        evaluation: null,
        created_at: new Date().toISOString(),
      });
    }

    const interview = {
      id,
      user_id: user?.id,
      candidate_name: user?.full_name || 'Candidate',
      job_role: config.job_role,
      experience_level: config.experience_level,
      category: config.category,
      difficulty: config.difficulty,
      total_questions: count,
      current_question_index: 1,
      status: 'in_progress',
      duration_seconds: 0,
      final_score: null,
      created_at: new Date().toISOString(),
      completed_at: null,
      questions: picked,
      report: null,
    };

    const all = readJson(KEYS.interviews, []);
    all.push(interview);
    writeJson(KEYS.interviews, all);
    return { interview, questions: picked };
  },

  async listInterviews(params = {}) {
    const user = getCurrentDemoUser();
    let list = readJson(KEYS.interviews, [])
      .filter((i) => i.user_id === user?.id)
      .slice()
      .reverse();

    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (i) => i.job_role.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
      );
    }
    if (params.status) list = list.filter((i) => i.status === params.status);
    if (params.category) list = list.filter((i) => i.category === params.category);
    if (params.difficulty) list = list.filter((i) => i.difficulty === params.difficulty);

    const mapped = list.map((i) => ({
      ...i,
      answered_count: (i.questions || []).filter((q) => Boolean(q.answer)).length,
    }));

    return {
      interviews: mapped,
      pagination: { page: 1, limit: mapped.length || 10, total: mapped.length, totalPages: 1 },
    };
  },

  async getQuestionBank(params = {}) {
    const user = getCurrentDemoUser();
    const interviews = readJson(KEYS.interviews, []).filter((i) => i.user_id === user?.id);
    let questions = [];
    interviews.forEach((i) => {
      (i.questions || []).forEach((q) => {
        questions.push({
          ...q,
          job_role: i.job_role,
          category: i.category,
          difficulty: i.difficulty,
          interview_status: i.status,
          user_answer: q.answer?.answer_text || null,
          score: q.evaluation ? Number(q.evaluation.overall_score) : null,
        });
      });
    });

    if (params.search) {
      const s = params.search.toLowerCase();
      questions = questions.filter(
        (q) =>
          q.question_text.toLowerCase().includes(s) ||
          (q.topic_tag || '').toLowerCase().includes(s) ||
          q.job_role.toLowerCase().includes(s)
      );
    }
    if (params.job_role) questions = questions.filter((q) => q.job_role === params.job_role);
    if (params.category) questions = questions.filter((q) => q.category === params.category);
    if (params.difficulty) questions = questions.filter((q) => q.difficulty === params.difficulty);

    questions.reverse();
    return {
      questions,
      pagination: { page: 1, limit: questions.length || 15, total: questions.length, totalPages: 1 },
    };
  },

  async getInterview(id) {
    const all = readJson(KEYS.interviews, []);
    const interview = all.find((i) => String(i.id) === String(id));
    if (!interview) {
      const err = new Error('Interview not found.');
      err.response = { status: 404, data: { message: err.message } };
      throw err;
    }
    return { interview, questions: interview.questions || [] };
  },

  async submitAnswer(interviewId, questionId, payload) {
    const all = readJson(KEYS.interviews, []);
    const interview = all.find((i) => String(i.id) === String(interviewId));
    if (!interview) throw new Error('Interview not found.');
    const q = (interview.questions || []).find((item) => String(item.id) === String(questionId));
    if (!q) throw new Error('Question not found.');

    q.answer = {
      id: Date.now(),
      answer_text: payload.answer_text,
      input_mode: payload.input_mode || 'text',
      time_spent_seconds: payload.time_spent_seconds || 0,
      submitted_at: new Date().toISOString(),
    };
    interview.duration_seconds = Math.max(interview.duration_seconds || 0, payload.duration_seconds || 0);
    writeJson(KEYS.interviews, all);
    return { message: 'Answer saved (Preview Mode).', answer: q.answer };
  },

  async getCorrectAnswer(interviewId, questionId) {
    const all = readJson(KEYS.interviews, []);
    const interview = all.find((i) => String(i.id) === String(interviewId));
    const q = (interview?.questions || []).find((item) => String(item.id) === String(questionId));
    return {
      question_id: q?.id,
      question_number: q?.question_number,
      correct_answer: q?.correct_answer || 'Review the core principles and provide a concrete example.',
    };
  },

  async updateProgress(interviewId, payload) {
    const all = readJson(KEYS.interviews, []);
    const interview = all.find((i) => String(i.id) === String(interviewId));
    if (interview) {
      interview.duration_seconds = Math.max(interview.duration_seconds || 0, payload.duration_seconds || 0);
      interview.current_question_index = payload.current_question_index || interview.current_question_index;
      writeJson(KEYS.interviews, all);
    }
    return { message: 'Progress saved.' };
  },

  async completeInterview(interviewId, payload) {
    const all = readJson(KEYS.interviews, []);
    const interview = all.find((i) => String(i.id) === String(interviewId));
    if (!interview) throw new Error('Interview not found.');

    const answered = (interview.questions || []).filter((q) => q.answer?.answer_text);
    answered.forEach((q) => {
      if (!q.evaluation) {
        q.evaluation = buildEvaluation(q, q.answer.answer_text);
      }
    });

    const totalScore = answered.reduce((s, q) => s + Number(q.evaluation.overall_score || 0), 0);
    const maxScore = Math.max(100, answered.length * 100);
    const pct = Math.round((totalScore / maxScore) * 10000) / 100;

    interview.duration_seconds = Math.max(interview.duration_seconds || 0, payload?.duration_seconds || 0);
    interview.status = 'completed';
    interview.final_score = pct;
    interview.completed_at = new Date().toISOString();
    interview.report = {
      id: Date.now(),
      interview_id: interview.id,
      total_score: totalScore,
      max_score: maxScore,
      overall_percentage: pct,
      answered_count: answered.length,
      strong_areas: ['Consistent participation across interview questions.', 'Clear practice workflow completion.'],
      weak_areas: ['Connect Cloud MySQL & GEMINI_API_KEY on Vercel for live AI rubric evaluation.'],
      ai_recommendations: [
        'Review every question\'s Correct Answer below and compare with your wording.',
        'Practice explaining answers clearly with real project examples.',
      ],
      summary_text: `Preview Mode Report: Completed ${answered.length} of ${interview.total_questions} questions with ${pct.toFixed(1)}% estimated score. Saved in this browser.`,
      readiness_level: computeReadiness(pct),
      generated_at: new Date().toISOString(),
    };

    writeJson(KEYS.interviews, all);
    return { interview, report: interview.report, questions: interview.questions };
  },

  async getReport(interviewId) {
    const all = readJson(KEYS.interviews, []);
    const interview = all.find((i) => String(i.id) === String(interviewId));
    if (!interview || !interview.report) {
      const err = new Error('Report not found.');
      err.response = { status: 404, data: { message: err.message } };
      throw err;
    }
    return { interview, report: interview.report, questions: interview.questions };
  },

  async deleteInterview(interviewId) {
    const all = readJson(KEYS.interviews, []).filter((i) => String(i.id) !== String(interviewId));
    writeJson(KEYS.interviews, all);
    return { message: 'Interview deleted.' };
  },

  async generateTask({ language, difficulty, topic, avoid_titles = [] }) {
    const pool = CODING_TASKS.filter(
      (t) => (language === 'HTML & CSS' ? t.language === 'HTML & CSS' : t.language === 'JavaScript')
    );
    const chosen =
      pool.find((t) => !avoid_titles.includes(t.title)) || pool[0] || CODING_TASKS[0];
    return {
      task: {
        ...chosen,
        language,
        difficulty,
        topic,
      },
    };
  },

  async evaluateCode({ code, runtime_output = '' }) {
    const lines = String(code || '').trim().split('\n').length;
    const hasError = /error|timed out|exception/i.test(runtime_output);
    const score = hasError ? 40 : lines >= 4 ? 82 : 55;
    return {
      evaluation: {
        score,
        passed: !hasError && lines >= 4,
        simulated_output: runtime_output || 'Preview Mode: Click "Run Code" (JS/HTML) to see live browser output.',
        feedback: hasError
          ? 'Your code threw a runtime error. Check the console output above and try again.'
          : 'Preview Mode check completed! Connect GEMINI_API_KEY + Cloud MySQL on Vercel for deep AI complexity and edge-case analysis.',
        bugs_or_issues: hasError ? [runtime_output] : [],
        suggestions: ['Test edge cases such as empty inputs and unexpected characters.'],
        time_complexity: '—',
        space_complexity: '—',
        improved_code: '',
      },
    };
  },
};
