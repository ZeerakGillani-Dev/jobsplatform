// @ts-nocheck
import { Router, Response } from 'express';
import { AppDataSource } from '../database';
import { ActivityLog } from '../entities/ActivityLog';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';

const router = Router();
const logRepo = () => AppDataSource.getRepository(ActivityLog);

// GET /api/activity-logs
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '50', userId, action, entityType, from, to } = req.query;

    const qb = logRepo().createQueryBuilder('l')
      .leftJoinAndSelect('l.user', 'user')
      .select(['l', 'user.id', 'user.firstName', 'user.lastName', 'user.email']);

    // Non-admins only see their own
    if (req.user!.role !== 'admin') {
      qb.andWhere('l.userId = :uid', { uid: req.user!.userId });
    } else if (userId) {
      qb.andWhere('l.userId = :userId', { userId });
    }

    if (action) qb.andWhere('l.action = :action', { action });
    if (entityType) qb.andWhere('l.entityType = :entityType', { entityType });
    if (from) qb.andWhere('l.createdAt >= :from', { from: new Date(from as string) });
    if (to) qb.andWhere('l.createdAt <= :to', { to: new Date(to as string) });

    qb.orderBy('l.createdAt', 'DESC')
      .skip((parseInt(page as string) - 1) * parseInt(limit as string))
      .take(parseInt(limit as string));

    const [items, total] = await qb.getManyAndCount();
    return res.json({ items, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
