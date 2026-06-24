const kitchenService = require('../services/kitchenService');

exports.login = async (req, res) => {
  console.log('Backend: POST /api/kitchen/login called');
  console.log('Backend: Request Body:', req.body);

  try {
    const { token, kitchenStaff } = await kitchenService.login(req.body);

    console.log('Backend: Kitchen staff logged in successfully:', kitchenStaff.email);

    res.json({
      success: true,
      token,
      kitchenStaff
    });
  } catch (err) {
    console.error('Backend: Kitchen login error:', err.message);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};
