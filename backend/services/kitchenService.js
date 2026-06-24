const User = require('../models/User');
const Admin = require('../models/Admin');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'tablebite_super_secret_jwt_key_2026';

class KitchenService {
  async login({ businessId, email, password }) {
    if (!businessId || !email || !password) {
      throw new Error('Business ID, Email/Username, and Password are required');
    }

    const trimmedBizId = businessId.trim();
    const trimmedEmail = email.trim().toLowerCase();

    console.log('Backend: Received businessId:', trimmedBizId);
    console.log('Backend: Login email:', trimmedEmail);

    // Verify Business ID exists
    const admin = await Admin.findOne({ businessId: trimmedBizId });
    if (!admin) {
      throw new Error('Invalid Business ID');
    }

    // Verify Staff belongs to that business (by email or name)
    const staff = await User.findOne({
      businessId: trimmedBizId,
      $or: [
        { email: trimmedEmail },
        { name: trimmedEmail }
      ]
    });

    console.log('Backend: MongoDB query result:', staff);

    if (!staff) {
      throw new Error('Staff not found');
    }

    // Verify Password correct
    const validPassword = await bcrypt.compare(password, staff.password);
    if (!validPassword) {
      throw new Error('Wrong password');
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        _id: staff._id, 
        role: staff.role, 
        name: staff.name, 
        restaurantId: staff.restaurant, 
        businessId: staff.businessId 
      },
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    const staffObj = staff.toObject();
    delete staffObj.password;

    return { token, kitchenStaff: staffObj };
  }
}

module.exports = new KitchenService();
