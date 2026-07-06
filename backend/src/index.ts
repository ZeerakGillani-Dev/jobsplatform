import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketServer } from 'socket.io';
import path from 'path';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';


dotenv.config();

import { AppDataSource } from './database';
import { User, UserRole } from './entities/User';

// Routes
import authRoutes from './routes/auth';
import tagRoutes from './routes/tags';
import profileRoutes from './routes/profiles';
import applicationRoutes from './routes/applications';
import dashboardRoutes from './routes/dashboard';
import chatRoutes from './routes/chat';
import ticketRoutes from './routes/tickets';
import activityLogRoutes from './routes/activityLog';

const app = express();
const server = http.createServer(app);

// Socket.io
const io = new SocketServer(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend in production
app.use(express.static(path.join(__dirname, '..', '..', 'frontend', 'dist')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/support', ticketRoutes);
app.use('/api/activity-logs', activityLogRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io for real-time chat
const userSockets = new Map<string, string>(); // userId -> socketId

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('register', (userId: string) => {
    userSockets.set(userId, socket.id);
    console.log(`User ${userId} registered with socket ${socket.id}`);
  });

  socket.on('join_conversation', (conversationId: string) => {
    socket.join(conversationId);
  });

  socket.on('send_message', (data: { conversationId: string; message: any }) => {
    socket.to(data.conversationId).emit('new_message', data.message);
  });

  socket.on('typing', (data: { conversationId: string; userId: string }) => {
    socket.to(data.conversationId).emit('user_typing', data);
  });

  socket.on('disconnect', () => {
    for (const [uid, sid] of userSockets) {
      if (sid === socket.id) { userSockets.delete(uid); break; }
    }
  });
});

// Catch-all for SPA
app.get('/{*path}', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'dist', 'index.html'));
});

const PORT = parseInt(process.env.PORT || '3001');

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    console.log('Database connected');

    // Seed default admin if not exists
    const userRepo = AppDataSource.getRepository(User);
    const adminExists = await userRepo.findOne({ where: { role: UserRole.ADMIN } });
    if (!adminExists) {
      const admin = userRepo.create({
        firstName: 'Admin',
        lastName: 'TSH',
        email: 'admin@thesoftwarehouse.com',
        password: await bcrypt.hash('admin123', 10),
        role: UserRole.ADMIN,
      });
      await userRepo.save(admin);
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
