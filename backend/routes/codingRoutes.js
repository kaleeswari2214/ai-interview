const express = require('express');
const CodingController = require('../controllers/codingController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.post('/generate', CodingController.generateTask);
router.post('/evaluate', CodingController.evaluateCode);

module.exports = router;
