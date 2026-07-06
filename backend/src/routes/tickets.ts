// @ts-nocheck
import { Router, Response } from 'express';
import { AppDataSource } from '../database';
import {
  FeatureRequest, FeatureRequestComment, FeatureRequestStatus,
  SupportTicket, TicketComment, TicketStatus
} from '../entities/Ticket';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { logActivity } from '../services/activityLog';
import { ActivityAction } from '../entities/ActivityLog';

const router = Router();
const frRepo = () => AppDataSource.getRepository(FeatureRequest);
const frCommentRepo = () => AppDataSource.getRepository(FeatureRequestComment);
const ticketRepo = () => AppDataSource.getRepository(SupportTicket);
const ticketCommentRepo = () => AppDataSource.getRepository(TicketComment);

// ─── Feature Requests ───

router.get('/feature-requests', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const requests = await frRepo().find({
      relations: { submittedBy: true, comments: { user: true } },
      order: { createdAt: 'DESC' }
    });
    return res.json(requests);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/feature-requests', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const fr = frRepo().create({
      title: req.body.title,
      description: req.body.description,
      submittedById: req.user!.userId,
    });
    const saved = await frRepo().save(fr);
    await logActivity(req.user!.userId, ActivityAction.FEATURE_REQUEST_CREATED, 'FeatureRequest', saved.id, req.body.title);
    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/feature-requests/:id/status', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const fr = await frRepo().findOne({ where: { id: req.params.id as string } });
    if (!fr) return res.status(404).json({ error: 'Not found' });
    fr.status = req.body.status;
    await frRepo().save(fr);
    await logActivity(req.user!.userId, ActivityAction.FEATURE_REQUEST_STATUS_CHANGED, 'FeatureRequest', fr.id,
      `Status → ${req.body.status}`);
    return res.json(fr);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/feature-requests/:id/comments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const comment = frCommentRepo().create({
      content: req.body.content,
      featureRequestId: req.params.id as string,
      userId: req.user!.userId,
    });
    const saved = await frCommentRepo().save(comment);
    const full = await frCommentRepo().findOne({ where: { id: saved.id }, relations: { user: true } });
    return res.status(201).json(full);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ─── Support Tickets ───

router.get('/tickets', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const qb = ticketRepo().createQueryBuilder('t')
      .leftJoinAndSelect('t.submittedBy', 'submitter')
      .leftJoinAndSelect('t.assignedTo', 'assignee')
      .leftJoinAndSelect('t.comments', 'comments')
      .leftJoinAndSelect('comments.user', 'commentUser');

    if (req.user!.role !== 'admin') {
      qb.where('t.submittedById = :uid', { uid: req.user!.userId });
    }
    qb.orderBy('t.createdAt', 'DESC');
    const tickets = await qb.getMany();
    return res.json(tickets);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/tickets', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const ticket = ticketRepo().create({
      title: req.body.title,
      description: req.body.description,
      priority: req.body.priority || 'medium',
      submittedById: req.user!.userId,
    });
    const saved = await ticketRepo().save(ticket);
    await logActivity(req.user!.userId, ActivityAction.TICKET_CREATED, 'SupportTicket', saved.id, req.body.title);
    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/tickets/:id/status', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const ticket = await ticketRepo().findOne({ where: { id: req.params.id as string } });
    if (!ticket) return res.status(404).json({ error: 'Not found' });
    ticket.status = req.body.status;
    if (req.body.assignedToId) ticket.assignedToId = req.body.assignedToId;
    await ticketRepo().save(ticket);
    await logActivity(req.user!.userId, ActivityAction.TICKET_STATUS_CHANGED, 'SupportTicket', ticket.id,
      `Status → ${req.body.status}`);
    return res.json(ticket);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/tickets/:id/comments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const comment = ticketCommentRepo().create({
      content: req.body.content,
      ticketId: req.params.id as string,
      userId: req.user!.userId,
    });
    const saved = await ticketCommentRepo().save(comment);
    const full = await ticketCommentRepo().findOne({ where: { id: saved.id }, relations: { user: true } });
    return res.status(201).json(full);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;