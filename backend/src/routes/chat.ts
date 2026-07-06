// @ts-nocheck
import { Router, Response } from 'express';
import { AppDataSource } from '../database';
import { Conversation, Message } from '../entities/Chat';
import { User } from '../entities/User';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { In } from 'typeorm';

const router = Router();
const convRepo = () => AppDataSource.getRepository(Conversation);
const msgRepo = () => AppDataSource.getRepository(Message);
const userRepo = () => AppDataSource.getRepository(User);

// GET /api/chat/conversations - List user's conversations
router.get('/conversations', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await convRepo()
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.members', 'm')
      .leftJoin('c.messages', 'msg')
      .where('m.id = :uid', { uid: req.user!.userId })
      .orderBy('c.updatedAt', 'DESC')
      .getMany();

    // Get last message for each
    const result = await Promise.all(conversations.map(async (conv) => {
      const lastMsg = await msgRepo().findOne({
        where: { conversationId: conv.id },
        order: { createdAt: 'DESC' },
        relations: { sender: true }
      });
      const unread = await msgRepo().count({
        where: { conversationId: conv.id, isRead: false, senderId: In(conv.members.filter(m => m.id !== req.user!.userId).map(m => m.id)) }
      });
      return { ...conv, lastMessage: lastMsg, unreadCount: unread };
    }));

    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/conversations - Create conversation (1-on-1 or group)
router.post('/conversations', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { memberIds, name, isGroup } = req.body;
    const allMemberIds = [...new Set([req.user!.userId, ...memberIds])];
    const members = await userRepo().find({ where: { id: In(allMemberIds) } });

    // For 1-on-1, check if conversation already exists
    if (!isGroup && allMemberIds.length === 2) {
      const existing = await convRepo()
        .createQueryBuilder('c')
        .leftJoinAndSelect('c.members', 'm')
        .where('c.isGroup = false')
        .getMany();

      const found = existing.find(c => {
        const ids = c.members.map(m => m.id).sort();
        return ids.length === 2 && ids[0] === allMemberIds.sort()[0] && ids[1] === allMemberIds.sort()[1];
      });

      if (found) return res.json(found);
    }

    const conv = convRepo().create({
      name: name || null,
      isGroup: isGroup || false,
      createdById: req.user!.userId,
      members,
    });
    const saved = await convRepo().save(conv);
    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/chat/conversations/:id/messages
router.get('/conversations/:id/messages', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '50' } = req.query;
    const messages = await msgRepo().find({
      where: { conversationId: req.params.id as string },
      relations: { sender: true },
      order: { createdAt: 'ASC' },
      skip: (parseInt(page as string) - 1) * parseInt(limit as string),
      take: parseInt(limit as string),
    });

    // Mark as read
    await msgRepo()
      .createQueryBuilder()
      .update(Message)
      .set({ isRead: true })
      .where('conversationId = :cid AND senderId != :uid AND isRead = false', {
        cid: req.params.id as string, uid: req.user!.userId
      })
      .execute();

    return res.json(messages);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/conversations/:id/messages
router.post('/conversations/:id/messages', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const msg = msgRepo().create({
      content: req.body.content,
      conversationId: req.params.id as string,
      senderId: req.user!.userId,
    });
    const saved = await msgRepo().save(msg);

    // Update conversation timestamp
    await convRepo().update(req.params.id as string, { updatedAt: new Date() });

    const full = await msgRepo().findOne({ where: { id: saved.id }, relations: { sender: true } });
    return res.status(201).json(full);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/conversations/:id/members (admin - add members to group)
router.post('/conversations/:id/members', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const conv = await convRepo().findOne({ where: { id: req.params.id as string }, relations: { members: true } });
    if (!conv || !conv.isGroup) return res.status(404).json({ error: 'Group not found' });

    const newMembers = await userRepo().find({ where: { id: In(req.body.memberIds) } });
    conv.members = [...conv.members, ...newMembers.filter(nm => !conv.members.find(m => m.id === nm.id))];
    await convRepo().save(conv);
    return res.json(conv);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;