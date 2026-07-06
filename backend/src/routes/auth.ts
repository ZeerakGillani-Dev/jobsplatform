// @ts-nocheck
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../database';
import { User, UserRole } from '../entities/User';
import { generateToken, authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { logActivity } from '../services/activityLog';
import { ActivityAction } from '../entities/ActivityLog';

const router = Router();
const userRepo = () => AppDataSource.getRepository(User);

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await userRepo().findOne({ where: { email } });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = generateToken({ userId: user.id, email: user.email, role: user.role });
    await logActivity(user.id, ActivityAction.USER_LOGIN, 'User', user.id);
    return res.json({
      token,
      user: { id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role }
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/register (admin only creates users)
router.post('/register', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;
    const existing = await userRepo().findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'Email already in use' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = userRepo().create({
      firstName, lastName, email, password: hashed,
      role: role || UserRole.APPLIER
    });
    await userRepo().save(user);
    await logActivity(req.user!.userId, ActivityAction.USER_CREATED, 'User', user.id, `Created user ${email}`);
    return res.status(201).json({
      id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await userRepo().findOne({ where: { id: req.user!.userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({
      id: user.id, firstName: user.firstName, lastName: user.lastName,
      email: user.email, role: user.role, avatarUrl: user.avatarUrl
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/users (admin - list all users)
router.get('/users', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const users = await userRepo().find({
      select: { id: true, firstName: true, lastName: true, email: true, role: true, isActive: true, createdAt: true }
    });
    return res.json(users);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
