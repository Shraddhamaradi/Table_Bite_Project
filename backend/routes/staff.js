const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { authorize } = require('../middleware/auth');

router.post('/', authorize('admin'), staffController.addStaff);
router.get('/', authorize('admin'), staffController.getStaff);

router.delete('/:id', authorize('admin'), staffController.deleteStaff);

module.exports = router;
