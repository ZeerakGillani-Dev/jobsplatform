const express = require('express');
const { Op } = require('sequelize');
const { ActivityLog, User } = require('../entities/models');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { page = '1', limit = '50', userId, action, entityType, from, to } = req.query;
    const where = {};

    if (req.user.role !== 'admin') where.userId = req.user.userId;
    else if (userId) where.userId = userId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;
    if (from) where.createdAt = { ...where.createdAt, [Op.gte]: new Date(from) };
    if (to) where.createdAt = { ...where.createdAt, [Op.lte]: new Date(to) };

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { rows: items, count: total } = await ActivityLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'email'] }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset,
    });
    return res.json({ items, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
