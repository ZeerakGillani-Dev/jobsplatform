const express = require('express');
const { FeatureRequest, FeatureRequestComment, SupportTicket, TicketComment, User } = require('../entities/models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../services/activityLog');

const router = express.Router();

// ─── Feature Requests ───
router.get('/feature-requests', authenticate, async (req, res) => {
  try {
    const items = await FeatureRequest.findAll({
      include: [
        { model: User, as: 'submittedBy', attributes: ['id', 'firstName', 'lastName'] },
        { model: FeatureRequestComment, as: 'comments', include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }] },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/feature-requests', authenticate, async (req, res) => {
  try {
    const fr = await FeatureRequest.create({ title: req.body.title, description: req.body.description, submittedById: req.user.userId });
    await logActivity(req.user.userId, 'feature_request_created', 'FeatureRequest', fr.id, req.body.title);
    return res.status(201).json(fr);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/feature-requests/:id/status', authenticate, requireAdmin, async (req, res) => {
  try {
    const fr = await FeatureRequest.findByPk(req.params.id);
    if (!fr) return res.status(404).json({ error: 'Not found' });
    fr.status = req.body.status;
    await fr.save();
    await logActivity(req.user.userId, 'feature_request_status_changed', 'FeatureRequest', fr.id, `Status → ${req.body.status}`);
    return res.json(fr);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/feature-requests/:id/comments', authenticate, async (req, res) => {
  try {
    const c = await FeatureRequestComment.create({ content: req.body.content, featureRequestId: req.params.id, userId: req.user.userId });
    const full = await FeatureRequestComment.findByPk(c.id, { include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }] });
    return res.status(201).json(full);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ─── Support Tickets ───
router.get('/tickets', authenticate, async (req, res) => {
  try {
    const where = req.user.role !== 'admin' ? { submittedById: req.user.userId } : {};
    const items = await SupportTicket.findAll({
      where,
      include: [
        { model: User, as: 'submittedBy', attributes: ['id', 'firstName', 'lastName'] },
        { model: User, as: 'assignedTo', attributes: ['id', 'firstName', 'lastName'] },
        { model: TicketComment, as: 'comments', include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }] },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/tickets', authenticate, async (req, res) => {
  try {
    const ticket = await SupportTicket.create({ title: req.body.title, description: req.body.description, priority: req.body.priority || 'medium', submittedById: req.user.userId });
    await logActivity(req.user.userId, 'ticket_created', 'SupportTicket', ticket.id, req.body.title);
    return res.status(201).json(ticket);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/tickets/:id/status', authenticate, async (req, res) => {
  try {
    const ticket = await SupportTicket.findByPk(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Not found' });
    ticket.status = req.body.status;
    if (req.body.assignedToId) ticket.assignedToId = req.body.assignedToId;
    await ticket.save();
    await logActivity(req.user.userId, 'ticket_status_changed', 'SupportTicket', ticket.id, `Status → ${req.body.status}`);
    return res.json(ticket);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/tickets/:id/comments', authenticate, async (req, res) => {
  try {
    const c = await TicketComment.create({ content: req.body.content, ticketId: req.params.id, userId: req.user.userId });
    const full = await TicketComment.findByPk(c.id, { include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }] });
    return res.status(201).json(full);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
