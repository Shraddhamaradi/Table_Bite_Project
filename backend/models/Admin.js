const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  businessId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  restaurantName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    default: 'admin'
  },
  currency: {
    type: String,
    default: 'INR',
    trim: true
  },
  logo: {
    type: String,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  contactNumber: {
    type: String,
    trim: true
  },
  openingTime: {
    type: String,
    trim: true
  },
  closingTime: {
    type: String,
    trim: true
  },
  themeColor: {
    type: String,
    default: '#E23744'
  },
  taxEnabled: {
    type: Boolean,
    default: false
  },
  taxRate: {
    type: Number,
    default: 0
  },
  notificationsEnabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Admin', adminSchema);
