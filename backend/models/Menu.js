const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  description: { 
    type: String,
    trim: true
  },
  price: { 
    type: Number, 
    required: true,
    min: 0
  },
  categoryName: { 
    type: String, 
    required: true
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  image: { 
    type: String 
  },
  isAvailable: { 
    type: Boolean, 
    default: true 
  },
  preparationTime: { 
    type: Number,
    description: "Estimated preparation time in minutes" 
  },
  dietaryTags: [{ 
    type: String, 
    enum: ['vegan', 'vegetarian', 'gluten-free', 'nut-free', 'halal'] 
  }]
}, { 
  timestamps: true 
});

module.exports = mongoose.model('Menu', menuSchema);
