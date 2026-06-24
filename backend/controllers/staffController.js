const staffService = require('../services/staffService');

exports.addStaff = async (req, res) => {
  console.log('Backend: POST /api/staff called');
  console.log('Backend: Request Body:', req.body);
  console.log('Backend: User from token:', req.user);

  try {
    const staff = await staffService.createStaff({
      ...req.body,
      restaurantId: req.user._id
    });

    console.log('Backend: Staff created successfully:', staff._id);

    res.status(201).json({
      success: true,
      message: 'Staff added successfully',
      staff
    });
  } catch (err) {
    console.error('Backend: Error adding staff:', err.message);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

exports.getStaff = async (req, res) => {
  try {
    const staff = await staffService.getAllStaff(req.user._id);
    res.json(staff);
  } catch (err) {
    console.error('Backend: Error fetching staff:', err.message);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;
    await staffService.deleteStaff(id, req.user._id);
    res.json({ success: true, message: 'Staff deleted successfully' });
  } catch (err) {
    console.error('Backend: Error deleting staff:', err.message);
    res.status(400).json({ success: false, message: err.message });
  }
};
