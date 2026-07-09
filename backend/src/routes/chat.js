const express = require('express');
const { Op } = require('sequelize');
const { Conversation, Message, User, ConversationMember } = require('../entities/models');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/conversations', authenticate, async (req, res) => {
  try {
    const conversations = await Conversation.findAll({
      include: [{ model: User, as: 'members', attributes: ['id', 'firstName', 'lastName', 'email', 'role'] }],
      order: [['updatedAt', 'DESC']],
    });
    // Filter to only conversations user is a member of
    const mine = conversations.filter(c => c.members.some(m => m.id === req.user.userId));

    const result = await Promise.all(mine.map(async (conv) => {
      const lastMsg = await Message.findOne({
        where: { conversationId: conv.id },
        order: [['createdAt', 'DESC']],
        include: [{ model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName'] }],
      });
      const unread = await Message.count({
        where: { conversationId: conv.id, isRead: false, senderId: { [Op.ne]: req.user.userId } },
      });
      return { ...conv.toJSON(), lastMessage: lastMsg, unreadCount: unread };
    }));
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/conversations', authenticate, async (req, res) => {
  try {
    const { memberIds, name, isGroup } = req.body;
    const allMemberIds = [...new Set([req.user.userId, ...memberIds])];

    if (!isGroup && allMemberIds.length === 2) {
      const existing = await Conversation.findAll({
        where: { isGroup: false },
        include: [{ model: User, as: 'members' }],
      });
      const found = existing.find(c => {
        const ids = c.members.map(m => m.id).sort();
        return ids.length === 2 && ids[0] === allMemberIds.sort()[0] && ids[1] === allMemberIds.sort()[1];
      });
      if (found) return res.json(found);
    }

    const conv = await Conversation.create({ name: name || null, isGroup: isGroup || false, createdById: req.user.userId });
    for (const uid of allMemberIds) {
      await ConversationMember.create({ conversationId: conv.id, userId: uid });
    }
    const full = await Conversation.findByPk(conv.id, { include: [{ model: User, as: 'members' }] });
    return res.status(201).json(full);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const messages = await Message.findAll({
      where: { conversationId: req.params.id },
      include: [{ model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName'] }],
      order: [['createdAt', 'ASC']],
    });
    await Message.update({ isRead: true }, {
      where: { conversationId: req.params.id, senderId: { [Op.ne]: req.user.userId }, isRead: false },
    });
    return res.json(messages);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const msg = await Message.create({ content: req.body.content, conversationId: req.params.id, senderId: req.user.userId });
    await Conversation.update({ updatedAt: new Date() }, { where: { id: req.params.id } });
    const full = await Message.findByPk(msg.id, { include: [{ model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName'] }] });
    return res.status(201).json(full);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/conversations/:id/members', authenticate, requireAdmin, async (req, res) => {
  try {
    for (const uid of req.body.memberIds) {
      const exists = await ConversationMember.findOne({ where: { conversationId: req.params.id, userId: uid } });
      if (!exists) await ConversationMember.create({ conversationId: req.params.id, userId: uid });
    }
    const conv = await Conversation.findByPk(req.params.id, { include: [{ model: User, as: 'members' }] });
    return res.json(conv);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
