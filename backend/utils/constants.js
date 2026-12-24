const JOB_ROLES = [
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

const EXPERIENCE_LEVELS = [
  'Fresher',
  '0–1 Years',
  '1–3 Years',
  '3–5 Years',
  '5+ Years',
];

const INTERVIEW_CATEGORIES = [
  'Technical Interview',
  'HR Interview',
  'Coding Interview',
  'Database Interview',
  'JavaScript Interview',
  'React Interview',
  'Node.js Interview',
  'Full Stack Interview',
];

const DIFFICULTY_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const QUESTION_COUNTS = [5, 10, 15, 20];

const READINESS_LEVELS = [
  'Needs Preparation',
  'Developing',
  'Interview Ready',
  'Strong Hire Ready',
];

function computeReadinessLevel(percentage) {
  const pct = Number(percentage) || 0;
  if (pct >= 85) return 'Strong Hire Ready';
  if (pct >= 70) return 'Interview Ready';
  if (pct >= 50) return 'Developing';
  return 'Needs Preparation';
}

module.exports = {
  JOB_ROLES,
  EXPERIENCE_LEVELS,
  INTERVIEW_CATEGORIES,
  DIFFICULTY_LEVELS,
  QUESTION_COUNTS,
  READINESS_LEVELS,
  computeReadinessLevel,
};
