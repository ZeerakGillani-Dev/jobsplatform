import { Router, Response } from 'express';
import { AppDataSource } from '../database';
import { Tag } from '../entities/Tag';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { logActivity } from '../services/activityLog';
import { ActivityAction } from '../entities/ActivityLog';

const router = Router();
const tagRepo = () => AppDataSource.getRepository(Tag);

// GET /api/tags
router.get('/', authenticate, async (_req: AuthRequest, res: Response) => {
  try {
    const tags = await tagRepo().find({ order: { name: 'ASC' } });
    return res.json(tags);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/tags (admin)
router.post('/', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { name, color } = req.body;
    const existing = await tagRepo().findOne({ where: { name } });
    if (existing) return res.status(400).json({ error: 'Tag already exists' });
    const tag = tagRepo().create({ name, color: color || '#6366f1' });
    await tagRepo().save(tag);
    await logActivity(req.user!.userId, ActivityAction.TAG_CREATED, 'Tag', tag.id, `Created tag: ${name}`);
    return res.status(201).json(tag);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/tags/:id (admin)
router.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const tag = await tagRepo().findOne({ where: { id: req.params.id as string } });
    if (!tag) return res.status(404).json({ error: 'Tag not found' });
    await tagRepo().remove(tag);
    await logActivity(req.user!.userId, ActivityAction.TAG_DELETED, 'Tag', req.params.id as string, `Deleted tag: ${tag.name}`);
    return res.json({ message: 'Tag deleted' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
