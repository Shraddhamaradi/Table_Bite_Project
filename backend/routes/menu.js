const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menuController');
const { authorize, authenticate } = require('../middleware/auth');

// Public routes — customers pass ?restaurantId=<id> to get menu for a specific restaurant
router.get('/all', menuController.getAllMenu);
router.get('/', menuController.getAllMenu);

// Admin-authenticated GET — returns only the logged-in admin's menu (no query param needed)
router.get('/admin/mine', authorize('admin'), menuController.getAdminMenu);

// Admin only mutation routes
router.post('/', authorize('admin'), menuController.addMenuItem);
router.put('/:id', authorize('admin'), menuController.updateMenuItem);
router.patch('/:id/toggle-availability', authorize('admin'), menuController.toggleAvailability);
router.delete('/:id', authorize('admin'), menuController.deleteMenuItem);

module.exports = router;
