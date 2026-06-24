const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Menu', 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true, 
    min: 1, 
    default: 1 
  },
  specialInstructions: { 
    type: String,
    trim: true,
    maxLength: 500
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  table: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Table', 
    required: true 
  },
  items: [orderItemSchema],
  status: { 
    type: String, 
    enum: ['pending', 'preparing', 'ready', 'completed'], 
    default: 'pending' 
  },
  totalAmount: { 
    type: Number, 
    required: true,
    min: 0
  },
  paymentStatus: { 
    type: String, 
    enum: ['unpaid', 'paid', 'refunded'], 
    default: 'unpaid' 
  },
  customerSessionId: { 
    type: String,
    description: "Optional ID to track the guest placing the order without a user account"
  },
  paymentTime: {
    type: Date
  },
  sessionId: {
    type: String,
    required: true,
    description: "Ties the order to a specific table session. Copied from table.currentSessionId."
  },
  isActive: {
    type: Boolean,
    default: true,
    description: "True for active sessions. Becomes false when the bill is marked as paid."
  }
}, { 
  timestamps: true 
});

module.exports = mongoose.model('Order', orderSchema);
