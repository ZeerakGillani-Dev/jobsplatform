const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../entities/models');
const { authenticate, requireAdmin, generateToken } = require('../middleware/auth');
const { logActivity } = require('../services/activityLog');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !user.isActive) return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = generateToken({ userId: user.id, email: user.email, role: user.role });
    await logActivity(user.id, 'user_login', 'User', user.id);
    return res.json({
      token,
      user: { id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/register (admin only)
router.post('/register', authenticate, requireAdmin, async (req, res) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email already in use' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ firstName, lastName, email, password: hashed, role: role || 'applier' });
    await logActivity(req.user.userId, 'user_created', 'User', user.id, `Created user ${email}`);
    return res.status(201).json({ id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.userId, { attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'avatarUrl'] });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/users (admin)
router.get('/users', authenticate, requireAdmin, async (req, res) => {
  try {
    const users = await User.findAll({ attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'isActive', 'createdAt'] });
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
