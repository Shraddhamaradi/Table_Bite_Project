const Order = require('../models/Order');
const Table = require('../models/Table');
const socketIO = require('../socket');

exports.getLiveOrders = async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId || req.user._id;
    if (!restaurantId) {
      return res.status(403).json({ message: 'Access denied. No restaurant associated.' });
    }

    const filter = { 
      status: { $in: ['pending', 'preparing', 'ready'] },
      restaurant: restaurantId
    };

    const orders = await Order.find(filter)
      .populate('table')
      .populate('items.menuItem')
      .sort({ createdAt: 1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({ restaurant: req.user._id })
      .populate('table')
      .populate('items.menuItem')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOrdersByTable = async (req, res) => {
  try {
    const filter = { table: req.params.tableId, isActive: true };
    if (req.query.sessionId) {
      filter.sessionId = req.query.sessionId;
    }
    const orders = await Order.find(filter)
      .populate('items.menuItem')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const { table: tableId, items, totalAmount, restaurantId } = req.body;

    const table = await Table.findById(tableId);
    if (!table) return res.status(404).json({ message: 'Table not found' });

    // Use restaurantId from the table itself for integrity
    const restaurant = restaurantId || table.restaurant;
    const sessionId = table.currentSessionId || require('uuid').v4();

    // Check for existing active unpaid order
    let activeOrder = await Order.findOne({ 
      table: tableId, 
      isActive: true, 
      paymentStatus: 'unpaid' 
    });

    let newOrder;
    const io = socketIO.getIo();

    if (activeOrder) {
      console.log('Backend: Found existing unpaid order, appending items...');
      activeOrder.items.push(...items);
      activeOrder.totalAmount += totalAmount;
      if (activeOrder.status === 'ready' || activeOrder.status === 'completed') {
        activeOrder.status = 'preparing'; 
      }
      activeOrder.sessionId = sessionId;
      newOrder = await activeOrder.save();

      const populatedOrder = await Order.findById(newOrder._id)
        .populate('table')
        .populate('items.menuItem');

      io.to(`kitchen_${restaurant}`).emit('order_status_changed', populatedOrder);
      io.to(`admin_${restaurant}`).emit('order_status_changed', populatedOrder);
      io.to(`table_${table.tableNumber}`).emit('order_updated', populatedOrder);

      return res.status(200).json(populatedOrder);
    }

    console.log('Backend: Creating new order...');
    const order = new Order({ 
      restaurant, 
      table: tableId, 
      items, 
      totalAmount,
      sessionId,
      isActive: true
    });
    newOrder = await order.save();

    if (table.status === 'available') {
      table.status = 'occupied';
      await table.save();
    }

    const populatedOrder = await Order.findById(newOrder._id)
      .populate('table')
      .populate('items.menuItem');

    io.to(`kitchen_${restaurant}`).emit('new_order', populatedOrder);
    io.to(`admin_${restaurant}`).emit('new_order', populatedOrder);
    io.to(`table_${table.tableNumber}`).emit('order_updated', populatedOrder);

    res.status(201).json(populatedOrder);
  } catch (err) {
    console.error('Backend: Error creating order:', err);
    res.status(400).json({ message: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id).populate('table');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Validate ownership
    const restaurantId = req.user.restaurantId || req.user._id;
    if (order.restaurant.toString() !== restaurantId.toString()) {
      return res.status(403).json({ message: 'Forbidden. You do not own this order.' });
    }

    order.status = status;
    const updatedOrder = await order.save();

    const populatedOrder = await Order.findById(updatedOrder._id)
      .populate('table')
      .populate('items.menuItem');

    const io = socketIO.getIo();
    io.to(`kitchen_${order.restaurant}`).emit('order_status_changed', populatedOrder);
    io.to(`admin_${order.restaurant}`).emit('order_status_changed', populatedOrder);
    io.to(`table_${order.table.tableNumber}`).emit('order_status_changed', populatedOrder);

    res.json(populatedOrder);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getActiveBill = async (req, res) => {
  try {
    const { tableId } = req.params;
    // Find latest unpaid active order for this table
    const order = await Order.findOne({ table: tableId, paymentStatus: 'unpaid', isActive: true })
      .populate('table')
      .populate('items.menuItem')
      .sort({ createdAt: -1 });
    
    if (!order) {
      return res.status(404).json({ message: 'No active bill found for this table' });
    }
    
    // Get the admin's currency
    const admin = await require('../models/Admin').findById(order.restaurant);
    const currency = admin ? admin.currency : 'INR';

    res.json({ order, currency });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.processPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id).populate('table');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Prevent duplicate processing
    if (order.paymentStatus === 'paid') {
      console.log('Backend: Order already paid, ignoring duplicate request.');
      return res.status(400).json({ message: 'Order is already paid.' });
    }

    // Validate ownership
    const restaurantId = req.user.restaurantId || req.user._id;
    if (order.restaurant.toString() !== restaurantId.toString()) {
      return res.status(403).json({ message: 'Forbidden. You do not own this order.' });
    }

    order.paymentStatus = 'paid';
    order.paymentTime = new Date();
    order.status = 'completed'; // usually paid means completed
    order.isActive = false;
    
    const table = await Table.findById(order.table._id);
    if (table) {
      table.status = 'available';
      table.currentSessionId = require('uuid').v4(); // rotate session
      await table.save();
      
      // Deactivate all active orders for this table
      await Order.updateMany(
        { table: table._id, isActive: true },
        { $set: { isActive: false } }
      );
    }

    const updatedOrder = await order.save();

    const populatedOrder = await Order.findById(updatedOrder._id)
      .populate('table')
      .populate('items.menuItem');

    const io = socketIO.getIo();
    io.to(`kitchen_${order.restaurant}`).emit('order_status_changed', populatedOrder);
    io.to(`admin_${order.restaurant}`).emit('order_status_changed', populatedOrder);
    io.to(`table_${order.table.tableNumber}`).emit('payment_confirmed', populatedOrder);
    io.to(`table_${order.table.tableNumber}`).emit('session_cleared', { tableId: order.table._id });

    res.json(populatedOrder);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
