const Category = require('../models/Category');

exports.getCategories = async (req, res) => {
  try {
    const filter = { restaurant: req.user._id };
    const categories = await Category.find(filter).sort({ createdAt: -1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const { categoryName } = req.body;
    
    if (!categoryName) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    // businessId is usually stored in the admin user model or token
    const businessId = req.user.businessId || 'default'; // fallback if not available

    const existing = await Category.findOne({ businessId, categoryName: { $regex: new RegExp(`^${categoryName}$`, 'i') } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.create({
      businessId,
      restaurant: req.user._id,
      categoryName,
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, category });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { categoryName } = req.body;
    
    // Check if new name exists
    const businessId = req.user.businessId || 'default';
    const existing = await Category.findOne({ 
      businessId, 
      categoryName: { $regex: new RegExp(`^${categoryName}$`, 'i') },
      _id: { $ne: req.params.id }
    });
    
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category name already in use' });
    }

    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user._id },
      { categoryName },
      { new: true }
    );

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    
    // Also update all menu items that use this category to keep categoryName in sync
    const Menu = require('../models/Menu');
    await Menu.updateMany(
      { categoryId: category._id },
      { $set: { categoryName: categoryName } }
    );

    res.json({ success: true, category });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    // Check if any menu items use this category
    const Menu = require('../models/Menu');
    const menuItems = await Menu.find({ categoryId: req.params.id });
    
    if (menuItems.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete category because it has active menu items.' 
      });
    }

    const category = await Category.findOneAndDelete({ _id: req.params.id, restaurant: req.user._id });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
