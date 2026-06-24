const express = require('express');
const router = express.Router();
const tableController = require('../controllers/tableController');
const { authorize } = require('../middleware/auth');

router.get('/', authorize('admin'), tableController.getAllTables);
router.post('/', authorize('admin'), tableController.addTable);
router.delete('/:id', authorize('admin'), tableController.deleteTable);
router.get('/:qrCodeId', tableController.validateQRCode);
router.get('/validate/:qrCodeId', tableController.validateQRCode);

module.exports = router;
