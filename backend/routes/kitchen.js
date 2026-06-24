const express = require('express');
const router = express.Router();
const kitchenController = require('../controllers/kitchenController');

router.post('/login', kitchenController.login);

module.exports = router;
