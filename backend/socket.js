let io;

module.exports = {
  init: (server) => {
    const { Server } = require('socket.io');
    io = new Server(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE']
      }
    });

    io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      // Customer joins table room (for order status updates)
      socket.on('join_table', (tableNumber) => {
        const room = `table_${tableNumber}`;
        socket.join(room);
        console.log(`Socket ${socket.id} joined ${room}`);
      });

      // Kitchen joins restaurant-specific kitchen room
      // Expects: { restaurantId }
      socket.on('join_kitchen', ({ restaurantId } = {}) => {
        const room = restaurantId ? `kitchen_${restaurantId}` : 'kitchen_room';
        socket.join(room);
        console.log(`Socket ${socket.id} joined ${room}`);
      });

      // Admin joins restaurant-specific admin room
      // Expects: { restaurantId }
      socket.on('join_admin', ({ restaurantId } = {}) => {
        const room = restaurantId ? `admin_${restaurantId}` : 'admin_room';
        socket.join(room);
        console.log(`Socket ${socket.id} joined ${room}`);
      });

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    return io;
  },
  getIo: () => {
    if (!io) {
      throw new Error('Socket.io is not initialized!');
    }
    return io;
  }
};
