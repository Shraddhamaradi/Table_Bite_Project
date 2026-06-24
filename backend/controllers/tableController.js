const Table = require('../models/Table');
const { v4: uuidv4 } = require('uuid');

exports.getAllTables = async (req, res) => {
  try {
    const tables = await Table.find({ restaurant: req.user._id }).sort({ tableNumber: 1 });
    res.json(tables);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addTable = async (req, res) => {
  try {
    const { tableNumber, capacity } = req.body;

    // Check if table number already exists for this restaurant
    const existing = await Table.findOne({ restaurant: req.user._id, tableNumber });
    if (existing) return res.status(400).json({ message: `Table ${tableNumber} already exists for this restaurant` });

    // Generate a globally unique QR code ID using restaurant id + table number + uuid fragment
    const qrCodeId = `${req.user._id}_TABLE_${tableNumber}_${uuidv4().slice(0, 8).toUpperCase()}`;

    const table = new Table({ restaurant: req.user._id, tableNumber, capacity, qrCodeId });
    await table.save();

    res.status(201).json(table);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.validateQRCode = async (req, res) => {
  const { qrCodeId } = req.params;
  console.log(`\n--- Table QR Validation ---`);
  console.log(`Backend: Received param: "${qrCodeId}"`);
  console.log(`Backend: Decoded param: "${decodeURIComponent(qrCodeId)}"`);
  
  try {
    const mongoose = require('mongoose');
    let table = null;

    // Strategy 1: Find by exact qrCodeId field
    table = await Table.findOne({ qrCodeId: qrCodeId });
    if (table) {
      console.log(`Backend: Found table by exact qrCodeId match`);
    }

    // Strategy 2: Try URL-decoded version
    if (!table) {
      const decoded = decodeURIComponent(qrCodeId);
      if (decoded !== qrCodeId) {
        table = await Table.findOne({ qrCodeId: decoded });
        if (table) console.log(`Backend: Found table by decoded qrCodeId`);
      }
    }

    // Strategy 3: Try MongoDB ObjectId lookup
    if (!table && mongoose.isValidObjectId(qrCodeId)) {
      table = await Table.findById(qrCodeId);
      if (table) console.log(`Backend: Found table by _id`);
    }

    if (!table) {
      console.error(`Backend: Table NOT found for: "${qrCodeId}"`);
      // Log existing tables for debugging
      const allTables = await Table.find({}).select('qrCodeId tableNumber').limit(5);
      console.log(`Backend: Existing tables (first 5):`, allTables.map(t => ({ qr: t.qrCodeId, num: t.tableNumber })));
      return res.status(404).json({ message: 'Invalid table QR code. Table not found.' });
    }

    console.log(`Backend: Table found - Number: ${table.tableNumber}, Restaurant: ${table.restaurant}`);

    // Now try to populate Admin info including businessId and currency
    await table.populate('restaurant', 'restaurantName name businessId currency');
    let restaurantData = table.restaurant;

    // If Admin population failed, check User model
    if (!restaurantData || (restaurantData && !restaurantData.restaurantName)) {
      console.log(`Backend: Admin population incomplete, checking User model...`);
      const User = require('../models/User');
      
      const userId = table.populated('restaurant') || table.restaurant;
      
      if (userId) {
        const user = await User.findById(userId).select('name businessId restaurant');
        if (user) {
          // fetch admin currency for the user's restaurant
          const Admin = require('../models/Admin');
          let currency = 'INR';
          if (user.restaurant) {
            const admin = await Admin.findById(user.restaurant);
            if (admin) currency = admin.currency;
          }
          restaurantData = {
            _id: user._id,
            restaurantName: user.name + "'s Restaurant",
            name: user.name,
            businessId: user.businessId || '',
            currency: currency
          };
        }
      }
    }

    if (!restaurantData) {
      console.error(`Backend: Restaurant data missing for table ${qrCodeId}`);
      return res.status(404).json({ message: 'Restaurant information missing for this table.' });
    }

    const responseData = {
      tableNumber: table.tableNumber,
      tableId: table._id,
      qrCodeId: table.qrCodeId,
      restaurantId: restaurantData._id,
      restaurantName: restaurantData.restaurantName || restaurantData.name,
      businessId: restaurantData.businessId || '',
      currency: restaurantData.currency || 'INR',
      currentSessionId: table.currentSessionId
    };

    console.log(`Backend: Validation success:`, JSON.stringify(responseData));
    res.json(responseData);
  } catch (err) {
    console.error(`Backend: Error validating table "${qrCodeId}":`, err.message);
    res.status(500).json({ message: 'Server error validating table. ' + err.message });
  }
};

exports.deleteTable = async (req, res) => {
  try {
    const table = await Table.findOneAndDelete({ _id: req.params.id, restaurant: req.user._id });
    if (!table) return res.status(404).json({ message: 'Table not found or unauthorized' });
    res.json({ message: 'Table deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

