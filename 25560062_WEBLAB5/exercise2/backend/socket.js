const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const PRODUCTS_ROOM = 'products';
const ADMINS_ROOM = 'admins';
let ioInstance = null;

function initSocket(httpServer, allowedOrigins = true) {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Xác thực JWT khi handshake
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication failed: token missing'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userType = decoded.type; // ví dụ: 'admin' hoặc 'normal'
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    // Extended 1: Admin tự động join phòng 'admins'
    if (String(socket.userType || '').toLowerCase() === 'admin') {
      socket.join(ADMINS_ROOM);
    }

    console.log(`User ${socket.userId} (${socket.userType}) connected (socket ${socket.id})`);

    socket.on('products:join', () => socket.join(PRODUCTS_ROOM));
    socket.on('products:leave', () => socket.leave(PRODUCTS_ROOM));

    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected (socket ${socket.id})`);
    });
  });

  ioInstance = io;
  return io;
}

function broadcastProductUpdated(product, updatedBy) {
  if (!ioInstance) return;
  ioInstance.to(PRODUCTS_ROOM).emit('productUpdated', {
    product: product.toJSON ? product.toJSON() : product,
    updatedBy,
  });
}

module.exports = {
  initSocket,
  broadcastProductUpdated,
  PRODUCTS_ROOM,
  ADMINS_ROOM,
};