const Feedback = require('../models/Feedback');

exports.submitFeedback = async (req, res) => {
  try {
    const { restaurantId, orderId, customerName, rating, comment } = req.body;
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Valid rating between 1 and 5 is required' });
    }

    const feedback = new Feedback({
      restaurant: restaurantId,
      order: orderId,
      customerName,
      rating,
      comment
    });

    await feedback.save();
    
    // Emit real-time feedback update to the admin room
    const io = require('../socket').getIo();
    io.to(`admin_${restaurantId}`).emit('new_feedback', feedback);

    res.status(201).json({ message: 'Feedback submitted successfully', feedback });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getFeedback = async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId || req.user._id;
    const feedbackList = await Feedback.find({ restaurant: restaurantId })
      .populate('order', 'totalAmount createdAt')
      .sort({ createdAt: -1 });
    
    res.json(feedbackList);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
