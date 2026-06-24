const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authorize, authenticate } = require('../middleware/auth');

router.get('/live', authenticate, orderController.getLiveOrders);
router.get('/', authorize('admin'), orderController.getAllOrders);
router.get('/table/:tableId', orderController.getOrdersByTable);
router.get('/table/:tableId/bill', orderController.getActiveBill);
router.post('/', orderController.createOrder);
router.patch('/:id/status', authenticate, orderController.updateOrderStatus);
router.post('/:id/pay', authenticate, orderController.processPayment);

module.exports = router;
