const express = require('express');
const DashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.get('/stats', DashboardController.getStats);

module.exports = router;
