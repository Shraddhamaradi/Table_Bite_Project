const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { authorize, authenticate } = require('../middleware/auth');

router.post('/', feedbackController.submitFeedback);
router.get('/', authenticate, authorize('admin'), feedbackController.getFeedback);

module.exports = router;
