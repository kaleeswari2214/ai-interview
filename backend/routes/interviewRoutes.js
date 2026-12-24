const express = require('express');
const InterviewController = require('../controllers/interviewController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.post('/', InterviewController.create);
router.get('/', InterviewController.list);
router.get('/question-bank', InterviewController.getQuestionBank);
router.get('/:id', InterviewController.getById);
router.post('/:id/questions/:questionId/answer', InterviewController.submitAnswer);
router.get('/:id/questions/:questionId/correct-answer', InterviewController.getCorrectAnswer);
router.put('/:id/progress', InterviewController.updateProgress);
router.post('/:id/complete', InterviewController.complete);
router.get('/:id/report', InterviewController.getReport);
router.delete('/:id', InterviewController.remove);

module.exports = router;
