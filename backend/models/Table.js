const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  tableNumber: { 
    type: Number, 
    required: true
  },
  qrCodeId: { 
    type: String, 
    required: true, 
    unique: true,
    description: "Unique string embedded in the QR code for validation"
  },
  capacity: { 
    type: Number, 
    default: 4 
  },
  status: { 
    type: String, 
    enum: ['available', 'occupied', 'reserved', 'maintenance'], 
    default: 'available' 
  },
  currentSessionId: {
    type: String,
    default: () => require('uuid').v4(),
    description: "Tracks current dining session. Rotates on payment."
  }
}, { 
  timestamps: true 
});

module.exports = mongoose.model('Table', tableSchema);
