const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const rawFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const frontendUrls = rawFrontendUrl
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  frontendUrl: frontendUrls[0] || 'http://localhost:5173',
  frontendUrls,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ai_mock_interview',
    ssl: String(process.env.DB_SSL || '').toLowerCase() === 'true',
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'IntervIQ AI <no-reply@interviq.local>',
  },
};

function isAiConfigured() {
  if (config.ai.provider === 'openai') {
    return Boolean(config.ai.openaiApiKey && !config.ai.openaiApiKey.startsWith('your_'));
  }
  return Boolean(config.ai.geminiApiKey && !config.ai.geminiApiKey.startsWith('your_'));
}

module.exports = { config, isAiConfigured };
