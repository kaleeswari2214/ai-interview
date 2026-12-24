const AIService = require('../services/aiService');
const { AppError } = require('../middleware/errorMiddleware');

const ALLOWED_LANGUAGES = ['JavaScript', 'Python', 'Java', 'SQL', 'HTML & CSS'];
const ALLOWED_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

const CodingController = {
  async generateTask(req, res, next) {
    try {
      const language = ALLOWED_LANGUAGES.includes(req.body.language)
        ? req.body.language
        : 'JavaScript';
      const difficulty = ALLOWED_DIFFICULTIES.includes(req.body.difficulty)
        ? req.body.difficulty
        : 'Beginner';
      const topic = String(req.body.topic || 'Arrays & Strings').trim().slice(0, 80);
      const avoidTitles = Array.isArray(req.body.avoid_titles)
        ? req.body.avoid_titles.map((t) => String(t)).slice(0, 20)
        : [];

      const task = await AIService.generateCodingTask({
        language,
        difficulty,
        topic,
        avoidTitles,
      });

      return res.status(201).json({ task });
    } catch (err) {
      return next(err);
    }
  },

  async evaluateCode(req, res, next) {
    try {
      const task = req.body.task;
      const code = String(req.body.code || '').trim();
      const language = String(req.body.language || task?.language || 'JavaScript').trim();
      const runtimeOutput = String(req.body.runtime_output || '').trim().slice(0, 4000);

      if (!task || !task.title || !task.description) {
        throw new AppError('Coding task details are required.', 400);
      }
      if (code.length < 5) {
        throw new AppError('Please write your solution code before checking.', 400);
      }

      const evaluation = await AIService.evaluateCodingSubmission({
        task,
        code,
        language,
        runtimeOutput,
      });

      return res.json({ evaluation });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = CodingController;
