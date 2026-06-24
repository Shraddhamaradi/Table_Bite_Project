const User = require('../models/User');
const Admin = require('../models/Admin');
const bcrypt = require('bcrypt');

class StaffService {
  async createStaff({ name, email, password, role, restaurantId }) {
    // Validation: prevent empty fields
    if (!name || !email || !password || !role) {
      throw new Error('All fields (name, email, password, role) are required');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Validation: prevent duplicate email
    const existingUser = await User.findOne({
      $or: [{ email: trimmedEmail }, { username: trimmedEmail }]
    });

    if (existingUser) {
      throw new Error('Staff member with this email already exists');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const admin = await Admin.findById(restaurantId);
    if (!admin || !admin.businessId) {
      throw new Error('Admin business ID not found. Cannot create staff.');
    }
    const businessId = admin.businessId;

    // Create staff in MongoDB
    const staff = new User({
      name: name.trim(),
      email: trimmedEmail,
      username: trimmedEmail, // fallback username to email for backwards compatibility
      password: hashedPassword,
      role: role.trim(),
      businessId,
      restaurant: restaurantId
    });

    await staff.save();

    // Return staff object without password
    const staffObj = staff.toObject();
    delete staffObj.password;

    return staffObj;
  }

  async getAllStaff(restaurantId) {
    return await User.find({ restaurant: restaurantId }).select('-password');
  }

  async deleteStaff(staffId, restaurantId) {
    const staff = await User.findOne({ _id: staffId, restaurant: restaurantId });
    if (!staff) {
      throw new Error('Staff not found or you do not have permission to delete this staff member');
    }
    await User.findByIdAndDelete(staffId);
    return true;
  }
}

module.exports = new StaffService();
