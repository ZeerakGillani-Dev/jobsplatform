require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server: SocketServer } = require('socket.io');
const path = require('path');
const bcrypt = require('bcryptjs');
const sequelize = require('./database');
const { User } = require('./entities/models');

const app = express();
const server = http.createServer(app);

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Socket.io
const io = new SocketServer(server, {
  cors: { origin: FRONTEND_URL, methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tags', require('./routes/tags'));
app.use('/api/profiles', require('./routes/profiles'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/support', require('./routes/tickets'));
app.use('/api/activity-logs', require('./routes/activityLog'));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io for real-time chat
const userSockets = new Map();

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('register', (userId) => {
    userSockets.set(userId, socket.id);
  });

  socket.on('join_conversation', (conversationId) => {
    socket.join(conversationId);
  });

  socket.on('send_message', (data) => {
    socket.to(data.conversationId).emit('new_message', data.message);
  });

  socket.on('typing', (data) => {
    socket.to(data.conversationId).emit('user_typing', data);
  });

  socket.on('disconnect', () => {
    for (const [uid, sid] of userSockets) {
      if (sid === socket.id) { userSockets.delete(uid); break; }
    }
  });
});

const PORT = parseInt(process.env.PORT || '3001');

async function bootstrap() {
  try {
    await sequelize.authenticate();
    console.log('Database connected');

    // Sync all models (create tables)
    await sequelize.sync({ alter: false });
    console.log('Tables synced');

    // Seed default admin
    const adminExists = await User.findOne({ where: { role: 'admin' } });
    if (!adminExists) {
      await User.create({
        firstName: 'Admin',
        lastName: 'TSH',
        email: 'admin@thesoftwarehouse.com',
        password: await bcrypt.hash('admin123', 10),
        role: 'admin',
      });
      console.log('Default admin created: admin@thesoftwarehouse.com / admin123');
    }

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    process.exit(1);
  }
}

bootstrap();
