const Menu = require('../models/Menu');
const mongoose = require('mongoose');

exports.getAllMenu = async (req, res) => {
  try {
    const { restaurantId, businessId, tableId } = req.query;
    const filter = { isAvailable: true };
    let finalRestaurantId = restaurantId;

    // Resolve restaurantId if businessId is provided
    if (businessId) {
      const Admin = require('../models/Admin');
      const admin = await Admin.findOne({ businessId });
      if (admin) {
        finalRestaurantId = admin._id;
      } else {
        // If businessId doesn't exist, we can't find a restaurant, return empty menu
        return res.json([]);
      }
    }

    // If tableId is provided, we can validate table ownership and set/verify restaurantId
    if (tableId) {
      const Table = require('../models/Table');
      const table = await Table.findOne({
        $or: [
          { _id: mongoose.isValidObjectId(tableId) ? tableId : null },
          { qrCodeId: tableId }
        ]
      });
      
      if (!table) {
        return res.status(404).json({ message: 'Table not found' });
      }

      if (finalRestaurantId && table.restaurant.toString() !== finalRestaurantId.toString()) {
        return res.status(400).json({ message: 'Table does not belong to this business' });
      }
      
      finalRestaurantId = table.restaurant;
    }

    if (finalRestaurantId) {
      filter.restaurant = finalRestaurantId;
    }

    const menu = await Menu.find(filter);
    res.json(menu);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAdminMenu = async (req, res) => {
  try {
    // Admin-scoped: returns ALL items (including unavailable) for the logged-in admin
    const menu = await Menu.find({ restaurant: req.user._id });
    res.json(menu);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addMenuItem = async (req, res) => {
  console.log('Backend: POST /api/menu called');
  console.log('Backend: Request Body:', req.body);
  console.log('Backend: User from token:', req.user);

  try {
    const { name, description, price, categoryId, categoryName, image } = req.body;
    
    if (!name || price === undefined || !categoryId || !categoryName) {
      console.error('Backend: Validation failed - missing required fields');
      return res.status(400).json({ 
        success: false, 
        message: 'Name, price, categoryId, and categoryName are required' 
      });
    }

    const menuItem = await Menu.create({
      restaurant: req.user._id,
      name,
      description,
      price: Number(price),
      categoryId,
      categoryName,
      image: image || ''
    });
    
    console.log('Backend: Menu item saved successfully:', menuItem._id);
    
    res.status(201).json({
      success: true,
      menuItem
    });
  } catch (err) {
    console.error('Backend: Error adding menu item:', err);
    res.status(400).json({ 
      success: false, 
      message: err.message,
      errors: err.errors // Include Mongoose validation errors
    });
  }
};

exports.updateMenuItem = async (req, res) => {
  try {
    const menuItem = await Menu.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user._id },
      req.body,
      { new: true }
    );
    if (!menuItem) return res.status(404).json({ message: 'Menu item not found or unauthorized' });

    const { getIo } = require('../socket');
    try {
      const io = getIo();
      io.emit('menu_updated', { restaurantId: req.user._id });
    } catch (socketErr) {
      console.error('Socket error on menu update:', socketErr);
    }

    res.json(menuItem);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteMenuItem = async (req, res) => {
  try {
    const menuItem = await Menu.findOneAndDelete({ _id: req.params.id, restaurant: req.user._id });
    if (!menuItem) return res.status(404).json({ message: 'Menu item not found or unauthorized' });
    res.json({ message: 'Menu item deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleAvailability = async (req, res) => {
  try {
    const menuItem = await Menu.findOne({ _id: req.params.id, restaurant: req.user._id });
    if (!menuItem) return res.status(404).json({ message: 'Menu item not found or unauthorized' });

    menuItem.isAvailable = !menuItem.isAvailable;
    await menuItem.save();

    const { getIo } = require('../socket');
    try {
      const io = getIo();
      io.emit('menu_updated', { restaurantId: req.user._id });
    } catch (socketErr) {
      console.error('Socket error on menu toggle:', socketErr);
    }

    res.json(menuItem);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
