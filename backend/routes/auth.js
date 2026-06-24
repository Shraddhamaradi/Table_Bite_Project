const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authorize, authenticate } = require('../middleware/auth');
const os = require('os');

router.post('/register', authorize('admin'), authController.register);
router.post('/login', authController.login);
router.get('/users', authorize('admin'), authController.getAllUsers);

router.post('/admin/register', authController.adminRegister);
router.post('/admin/login', authController.adminLogin);
router.put('/admin/currency', authenticate, authorize('admin'), authController.updateCurrency);
router.put('/admin/settings', authenticate, authorize('admin'), authController.updateSettings);
router.get('/admin/settings', authenticate, authorize('admin'), authController.getSettings);

router.get('/network-ip', (req, res) => {
  const interfaces = os.networkInterfaces();
  let networkIp = 'localhost';
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        networkIp = iface.address;
        break;
      }
    }
  }
  res.json({ networkIp });
});

module.exports = router;
