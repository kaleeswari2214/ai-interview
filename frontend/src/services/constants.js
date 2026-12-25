export const JOB_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'React Developer',
  'Node.js Developer',
  'Java Developer',
  'Python Developer',
  'Software Developer',
  'UI/UX Designer',
  'Data Analyst',
];

export const EXPERIENCE_LEVELS = [
  'Fresher',
  '0–1 Years',
  '1–3 Years',
  '3–5 Years',
  '5+ Years',
];

export const INTERVIEW_CATEGORIES = [
  'Technical Interview',
  'HR Interview',
  'Coding Interview',
  'Database Interview',
  'JavaScript Interview',
  'React Interview',
  'Node.js Interview',
  'Full Stack Interview',
];

export const DIFFICULTY_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const QUESTION_COUNTS = [5, 10, 15, 20];

export function formatDuration(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getScoreVariant(score) {
  const val = Number(score) || 0;
  if (val >= 80) return 'success';
  if (val >= 60) return 'primary';
  if (val >= 40) return 'warning';
  return 'danger';
}

export function getReadinessBadgeClass(level) {
  switch (level) {
    case 'Strong Hire Ready':
    case 'Interview Ready':
      return 'iq-badge-success';
    case 'Developing':
      return 'iq-badge-warning';
    case 'Needs Preparation':
      return 'iq-badge-danger';
    default:
      return 'iq-badge-neutral';
  }
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.status === 405) {
    return 'Backend API is not connected on this deployment. Check /api route and Vercel environment variables.';
  }
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}
