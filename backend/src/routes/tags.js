const express = require('express');
const { Tag } = require('../entities/models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../services/activityLog');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const tags = await Tag.findAll({ order: [['name', 'ASC']] });
    return res.json(tags);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, color } = req.body;
    const existing = await Tag.findOne({ where: { name } });
    if (existing) return res.status(400).json({ error: 'Tag already exists' });
    const tag = await Tag.create({ name, color: color || '#6366f1' });
    await logActivity(req.user.userId, 'tag_created', 'Tag', tag.id, `Created tag: ${name}`);
    return res.status(201).json(tag);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return res.status(404).json({ error: 'Tag not found' });
    await tag.destroy();
    await logActivity(req.user.userId, 'tag_deleted', 'Tag', req.params.id, `Deleted tag: ${tag.name}`);
    return res.json({ message: 'Tag deleted' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
