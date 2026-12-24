const InterviewModel = require('../models/interviewModel');
const ReportModel = require('../models/reportModel');
const AIService = require('../services/aiService');
const { AppError } = require('../middleware/errorMiddleware');
const { parsePositiveInt } = require('../middleware/validateMiddleware');
const {
  DIFFICULTY_LEVELS,
  EXPERIENCE_LEVELS,
  INTERVIEW_CATEGORIES,
  JOB_ROLES,
  QUESTION_COUNTS,
  computeReadinessLevel,
} = require('../utils/constants');

function assertOwnershipOrAdmin(interview, user) {
  if (!interview) {
    throw new AppError('Interview not found.', 404);
  }
  if (interview.user_id !== user.id && user.role !== 'admin') {
    throw new AppError('You do not have permission to access this interview.', 403);
  }
}

const InterviewController = {
  async create(req, res, next) {
    try {
      const job_role = String(req.body.job_role || '').trim();
      const experience_level = String(req.body.experience_level || '').trim();
      const category = String(req.body.category || '').trim();
      const difficulty = String(req.body.difficulty || '').trim();
      const total_questions = Number(req.body.total_questions);

      if (!JOB_ROLES.includes(job_role)) {
        throw new AppError('Please select a valid job role.', 400);
      }
      if (!EXPERIENCE_LEVELS.includes(experience_level)) {
        throw new AppError('Please select a valid experience level.', 400);
      }
      if (!INTERVIEW_CATEGORIES.includes(category)) {
        throw new AppError('Please select a valid interview category.', 400);
      }
      if (!DIFFICULTY_LEVELS.includes(difficulty)) {
        throw new AppError('Please select a valid difficulty level.', 400);
      }
      if (!QUESTION_COUNTS.includes(total_questions)) {
        throw new AppError('Number of questions must be 5, 10, 15, or 20.', 400);
      }

      // Fetch previously asked questions so AI generates fresh, non-repeating questions every time
      const previousQuestionTexts = await InterviewModel.getPreviouslyAskedQuestions(
        req.user.id,
        job_role,
        category,
        40
      );

      // Generate ALL questions upfront so user can freely click 1, 2, 3, 4, 5 anytime
      const generatedQuestions = await AIService.generateAllQuestions(
        {
          job_role,
          experience_level,
          category,
          difficulty,
          total_questions,
        },
        previousQuestionTexts
      );

      const interview = await InterviewModel.create({
        user_id: req.user.id,
        job_role,
        experience_level,
        category,
        difficulty,
        total_questions,
      });

      const createdQuestions = await InterviewModel.addQuestionsBulk(
        interview.id,
        generatedQuestions
      );

      return res.status(201).json({
        message: 'Interview created successfully.',
        interview,
        questions: createdQuestions.map((q) => ({ ...q, answer: null, evaluation: null })),
      });
    } catch (err) {
      return next(err);
    }
  },

  async list(req, res, next) {
    try {
      const result = await InterviewModel.listByUser(req.user.id, {
        search: req.query.search ? String(req.query.search).trim() : '',
        status: req.query.status ? String(req.query.status).trim() : '',
        category: req.query.category ? String(req.query.category).trim() : '',
        difficulty: req.query.difficulty ? String(req.query.difficulty).trim() : '',
        page: req.query.page,
        limit: req.query.limit,
      });
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      if (!interviewId) throw new AppError('Invalid interview ID.', 400);

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);

      const questions = await InterviewModel.getQuestionsWithDetails(interviewId);
      return res.json({ interview, questions });
    } catch (err) {
      return next(err);
    }
  },

  async submitAnswer(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      const questionId = parsePositiveInt(req.params.questionId);
      if (!interviewId || !questionId) {
        throw new AppError('Invalid interview or question ID.', 400);
      }

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);
      if (interview.user_id !== req.user.id) {
        throw new AppError('Only the interview owner can submit answers.', 403);
      }
      if (interview.status === 'completed') {
        throw new AppError('This interview has already been completed.', 400);
      }

      const question = await InterviewModel.findQuestionById(questionId, interviewId);
      if (!question) {
        throw new AppError('Question not found in this interview.', 404);
      }

      const answer_text = String(req.body.answer_text || '').trim();
      if (answer_text.length < 3) {
        throw new AppError('Please type or speak your answer before saving.', 400);
      }

      const allowedModes = ['text', 'voice', 'mixed'];
      const input_mode = allowedModes.includes(req.body.input_mode) ? req.body.input_mode : 'text';
      const time_spent_seconds = Math.max(0, Math.floor(Number(req.body.time_spent_seconds) || 0));
      const duration_seconds = Math.max(0, Math.floor(Number(req.body.duration_seconds) || 0));

      // Save or update user answer ONLY (evaluation runs in batch after all questions are completed)
      const savedAnswer = await InterviewModel.saveAnswer({
        interview_id: interviewId,
        question_id: questionId,
        user_id: req.user.id,
        answer_text,
        input_mode,
        time_spent_seconds,
      });

      await InterviewModel.updateProgress(interviewId, {
        duration_seconds,
        current_question_index: question.question_number,
      });

      return res.json({
        message: 'Answer saved. Submit all questions when ready to see your marks.',
        answer: savedAnswer,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateProgress(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      if (!interviewId) throw new AppError('Invalid interview ID.', 400);

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);

      await InterviewModel.updateProgress(interviewId, {
        duration_seconds: req.body.duration_seconds,
        current_question_index: req.body.current_question_index,
      });

      return res.json({ message: 'Progress saved.' });
    } catch (err) {
      return next(err);
    }
  },

  async complete(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      if (!interviewId) throw new AppError('Invalid interview ID.', 400);

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);

      if (interview.status === 'completed') {
        const report = await ReportModel.findByInterviewId(interviewId);
        const questions = await InterviewModel.getQuestionsWithDetails(interviewId);
        return res.json({ interview, report, questions });
      }

      let questions = await InterviewModel.getQuestionsWithDetails(interviewId);
      const answeredWithoutEval = questions.filter((q) => q.answer && !q.evaluation);
      const allAnswered = questions.filter((q) => q.answer);

      if (allAnswered.length === 0) {
        throw new AppError('Please answer at least one question before finishing the interview.', 400);
      }

      // Evaluate all un-evaluated answers together in batch once the user completes the interview
      if (answeredWithoutEval.length > 0) {
        const evaluations = await AIService.evaluateAllAnswers({
          interview,
          questionsWithAnswers: answeredWithoutEval,
        });

        for (const ev of evaluations) {
          await InterviewModel.saveEvaluation(ev);
        }

        questions = await InterviewModel.getQuestionsWithDetails(interviewId);
      }

      const answeredQuestions = questions.filter((q) => q.evaluation);
      const totalScore = answeredQuestions.reduce(
        (sum, q) => sum + Number(q.evaluation.overall_score || 0),
        0
      );
      const maxScore = answeredQuestions.length * 100;
      const overallPercentage = Math.round((totalScore / maxScore) * 10000) / 100;

      const aiSummary = await AIService.generateFinalReportSummary({
        interview,
        answeredQuestions,
        overallPercentage,
      });

      const report = await ReportModel.upsert({
        interview_id: interviewId,
        user_id: interview.user_id,
        total_score: Math.round(totalScore * 100) / 100,
        max_score: maxScore,
        overall_percentage: overallPercentage,
        answered_count: answeredQuestions.length,
        strong_areas: aiSummary.strong_areas,
        weak_areas: aiSummary.weak_areas,
        ai_recommendations: aiSummary.ai_recommendations,
        summary_text: aiSummary.summary_text,
        readiness_level: computeReadinessLevel(overallPercentage),
      });

      const updatedInterview = await InterviewModel.markCompleted(interviewId, {
        final_score: overallPercentage,
        duration_seconds: req.body.duration_seconds ?? interview.duration_seconds,
      });

      return res.json({
        message: 'Interview completed and final report generated.',
        interview: updatedInterview,
        report,
        questions,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getReport(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      if (!interviewId) throw new AppError('Invalid interview ID.', 400);

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);

      const report = await ReportModel.findByInterviewId(interviewId);
      if (!report) {
        throw new AppError('No final report found for this interview yet.', 404);
      }

      const questions = await InterviewModel.getQuestionsWithDetails(interviewId, {
        includeCorrectAnswer: true,
      });
      return res.json({ interview, report, questions });
    } catch (err) {
      return next(err);
    }
  },

  async getCorrectAnswer(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      const questionId = parsePositiveInt(req.params.questionId);
      if (!interviewId || !questionId) {
        throw new AppError('Invalid interview or question ID.', 400);
      }

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);

      const question = await InterviewModel.findQuestionById(questionId, interviewId);
      if (!question) {
        throw new AppError('Question not found in this interview.', 404);
      }

      let correctAnswer = question.correct_answer ? String(question.correct_answer).trim() : '';
      if (!correctAnswer) {
        correctAnswer = await AIService.generateCorrectAnswer({ interview, question });
        await InterviewModel.updateCorrectAnswer(questionId, correctAnswer);
      }

      return res.json({
        question_id: question.id,
        question_number: question.question_number,
        correct_answer: correctAnswer,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getQuestionBank(req, res, next) {
    try {
      const result = await InterviewModel.listQuestionBank(req.user.id, {
        search: req.query.search ? String(req.query.search).trim() : '',
        job_role: req.query.job_role ? String(req.query.job_role).trim() : '',
        category: req.query.category ? String(req.query.category).trim() : '',
        difficulty: req.query.difficulty ? String(req.query.difficulty).trim() : '',
        page: req.query.page,
        limit: req.query.limit,
      });
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      if (!interviewId) throw new AppError('Invalid interview ID.', 400);

      const interview = await InterviewModel.findById(interviewId);
      assertOwnershipOrAdmin(interview, req.user);

      await InterviewModel.deleteById(interviewId);
      return res.json({ message: 'Interview deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = InterviewController;
