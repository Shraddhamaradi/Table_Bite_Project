const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  businessId: {
    type: String, // String to match how businessId might be handled or ObjectId if it's ref
    required: true,
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  categoryName: {
    type: String,
    required: true,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  }
}, {
  timestamps: true
});

// Ensure a category name is unique per business
categorySchema.index({ businessId: 1, categoryName: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
