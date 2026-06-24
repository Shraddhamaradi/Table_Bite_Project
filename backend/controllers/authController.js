const User = require('../models/User');
const Admin = require('../models/Admin');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'tablebite_super_secret_jwt_key_2026';

exports.register = async (req, res) => {
  try {
    const { username, password, role, name } = req.body;
    let user = await User.findOne({ username });
    if (user) return res.status(400).json({ message: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = new User({ 
      username, 
      password: hashedPassword, 
      role, 
      name,
      restaurant: req.user._id 
    });
    await user.save();

    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username, isActive: true });
    if (!user) return res.status(400).json({ message: 'Invalid username or password' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ message: 'Invalid username or password' });

    const token = jwt.sign(
      { _id: user._id, role: user.role, name: user.name, restaurantId: user.restaurant }, 
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    let currency = 'INR';
    if (user.restaurant) {
      const admin = await Admin.findById(user.restaurant);
      if (admin) currency = admin.currency;
    }

    res.json({ token, role: user.role, name: user.name, restaurantId: user.restaurant, currency });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ restaurant: req.user._id }).select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.adminRegister = async (req, res) => {
  try {
    const { name, email, password, restaurantName } = req.body;
    if (!name || !email || !password || !restaurantName) {
      return res.status(400).json({ message: 'All fields (name, email, password, restaurantName) are required' });
    }

    const trimmedEmail = email.trim().toLowerCase();
    let admin = await Admin.findOne({ email: trimmedEmail });
    if (admin) return res.status(400).json({ message: 'Admin already exists with this email' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const { generateBusinessId } = require('../utils/idGenerator');

    let businessId;
    let adminSaved = false;
    let retries = 3;

    while (!adminSaved && retries > 0) {
      try {
        businessId = await generateBusinessId();
        admin = new Admin({
          name: name.trim(),
          email: trimmedEmail,
          password: hashedPassword,
          restaurantName: restaurantName.trim(),
          businessId
        });
        await admin.save();
        adminSaved = true;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern && err.keyPattern.businessId) {
          retries--;
          console.warn(`Backend: Duplicate businessId ${businessId} detected. Retrying... (${retries} attempts left)`);
          if (retries === 0) {
            throw new Error('Could not generate a unique Business ID. Please try registering again.');
          }
        } else {
          throw err;
        }
      }
    }

    // Generate token for immediate login
    const token = jwt.sign(
      { 
        _id: admin._id, 
        role: admin.role, 
        name: admin.name, 
        restaurantId: admin._id,
        businessId: admin.businessId 
      }, 
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(201).json({
      success: true,
      businessId: admin.businessId,
      token,
      currency: admin.currency,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        restaurantName: admin.restaurantName,
        role: admin.role
      }
    });
  } catch (err) {
    console.error('Backend: Admin register error:', err);
    if (err.code === 11000) {
      if (err.keyValue && err.keyValue.email) {
        return res.status(400).json({ message: 'Admin already exists with this email' });
      }
      if (err.keyValue && err.keyValue.businessId) {
        return res.status(400).json({ message: 'Business ID duplicate error. Please try again.' });
      }
    }
    res.status(500).json({ message: err.message });
  }
};

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(400).json({ message: 'Invalid email or password' });

    const validPassword = await bcrypt.compare(password, admin.password);
    if (!validPassword) return res.status(400).json({ message: 'Invalid email or password' });

    const token = jwt.sign(
      { 
        _id: admin._id, 
        role: admin.role, 
        name: admin.name, 
        restaurantId: admin._id,
        businessId: admin.businessId 
      }, 
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.json({ 
      success: true,
      token, 
      role: admin.role, 
      name: admin.name, 
      restaurantId: admin._id,
      businessId: admin.businessId,
      currency: admin.currency
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateCurrency = async (req, res) => {
  try {
    const { currency } = req.body;
    if (!currency) return res.status(400).json({ message: 'Currency is required' });
    
    const adminId = req.user.restaurantId || req.user._id;
    const admin = await Admin.findById(adminId);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    
    admin.currency = currency;
    await admin.save();
    
    res.json({ success: true, currency: admin.currency });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getSettings = async (req, res) => {
  try {
    const adminId = req.user.restaurantId || req.user._id;
    const admin = await Admin.findById(adminId).select('-password');
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    res.json({ success: true, settings: admin });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const adminId = req.user.restaurantId || req.user._id;
    const admin = await Admin.findById(adminId);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    const { 
      restaurantName, name, email, currency,
      logo, address, contactNumber, openingTime, closingTime,
      themeColor, taxEnabled, taxRate, notificationsEnabled, newPassword 
    } = req.body;

    if (restaurantName) admin.restaurantName = restaurantName;
    if (name) admin.name = name;
    if (email) admin.email = email;
    if (currency) admin.currency = currency;
    if (logo !== undefined) admin.logo = logo;
    if (address !== undefined) admin.address = address;
    if (contactNumber !== undefined) admin.contactNumber = contactNumber;
    if (openingTime !== undefined) admin.openingTime = openingTime;
    if (closingTime !== undefined) admin.closingTime = closingTime;
    if (themeColor !== undefined) admin.themeColor = themeColor;
    if (taxEnabled !== undefined) admin.taxEnabled = taxEnabled;
    if (taxRate !== undefined) admin.taxRate = Number(taxRate);
    if (notificationsEnabled !== undefined) admin.notificationsEnabled = notificationsEnabled;

    if (newPassword) {
      const salt = await bcrypt.genSalt(10);
      admin.password = await bcrypt.hash(newPassword, salt);
    }

    await admin.save();
    
    // We do not return the password hash
    const updatedAdmin = await Admin.findById(adminId).select('-password');
    res.json({ success: true, settings: updatedAdmin });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
