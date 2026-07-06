// @ts-nocheck
import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { AppDataSource } from '../database';
import { CandidateProfile, ApprovalStatus, SkillSubsection, SkillItem, WorkExperience } from '../entities/CandidateProfile';
import { Tag } from '../entities/Tag';
import { User, UserRole } from '../entities/User';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { logActivity } from '../services/activityLog';
import { ActivityAction } from '../entities/ActivityLog';
import { calculateCompleteness } from '../services/completeness';
import { In } from 'typeorm';

const router = Router();
const profileRepo = () => AppDataSource.getRepository(CandidateProfile);
const subsectionRepo = () => AppDataSource.getRepository(SkillSubsection);
const skillItemRepo = () => AppDataSource.getRepository(SkillItem);
const workExpRepo = () => AppDataSource.getRepository(WorkExperience);
const tagRepo = () => AppDataSource.getRepository(Tag);

// Multer for CV upload
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (_req, file, cb) => {
    cb(null, `cv-${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/profiles
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status, tag } = req.query;
    const qb = profileRepo().createQueryBuilder('p')
      .leftJoinAndSelect('p.tags', 'tag')
      .leftJoinAndSelect('p.skillSubsections', 'ss')
      .leftJoinAndSelect('ss.items', 'si')
      .leftJoinAndSelect('p.workExperiences', 'we')
      .leftJoinAndSelect('p.createdBy', 'creator')
      .select([
        'p', 'tag', 'ss', 'si', 'we',
        'creator.id', 'creator.firstName', 'creator.lastName'
      ]);

    if (status) {
      qb.andWhere('p.approvalStatus = :status', { status });
    } else if (req.user!.role !== 'admin') {
      // Appliers should not see rejected profiles
      qb.andWhere('p.approvalStatus != :rejected', { rejected: 'rejected' });
    }
    if (tag) {
      qb.andWhere('tag.id = :tagId', { tagId: tag });
    }
    qb.orderBy('p.createdAt', 'DESC');
    const profiles = await qb.getMany();
    return res.json(profiles);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/profiles/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await profileRepo().findOne({
      where: { id: req.params.id as string },
      relations: { tags: true, skillSubsections: { items: true }, workExperiences: true, createdBy: true, approvedBy: true }
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    return res.json(profile);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const {
      firstName, lastName, email, phone, address, postCode, dob,
      linkedin, github, about, tagIds, skillSubsections, workExperiences
    } = req.body;

    const isAdmin = req.user!.role === UserRole.ADMIN;

    // Resolve tags
    let tags: Tag[] = [];
    if (tagIds && tagIds.length > 0) {
      tags = await tagRepo().find({ where: { id: In(tagIds) } });
    }

    const profile = profileRepo().create({
      firstName, lastName, email, phone, address, postCode,
      dob: dob ? new Date(dob) : undefined,
      linkedin, github, about,
      createdById: req.user!.userId,
      approvalStatus: isAdmin ? ApprovalStatus.APPROVED : ApprovalStatus.PENDING,
      approvedById: isAdmin ? req.user!.userId : undefined,
      tags,
    });

    const saved = await profileRepo().save(profile);

    // Create skill subsections
    if (skillSubsections && skillSubsections.length > 0) {
      for (const ss of skillSubsections) {
        const sub = subsectionRepo().create({
          name: ss.name,
          sortOrder: ss.sortOrder || 0,
          candidateId: saved.id,
        });
        const savedSub = await subsectionRepo().save(sub);
        if (ss.items && ss.items.length > 0) {
          for (const item of ss.items) {
            const si = skillItemRepo().create({
              name: item.name,
              sortOrder: item.sortOrder || 0,
              subsectionId: savedSub.id,
            });
            await skillItemRepo().save(si);
          }
        }
      }
    }

    // Create work experiences
    if (workExperiences && workExperiences.length > 0) {
      for (const we of workExperiences) {
        const exp = workExpRepo().create({
          company: we.company,
          role: we.role,
          description: we.description,
          employmentType: we.employmentType,
          workSetup: we.workSetup,
          startDate: new Date(we.startDate),
          endDate: we.endDate ? new Date(we.endDate) : undefined,
          isCurrent: we.isCurrent || false,
          candidateId: saved.id,
        });
        await workExpRepo().save(exp);
      }
    }

    // Calculate completeness
    const full = await profileRepo().findOne({
      where: { id: saved.id },
      relations: { tags: true, skillSubsections: { items: true }, workExperiences: true }
    });
    if (full) {
      full.completenessPercentage = calculateCompleteness(full);
      await profileRepo().save(full);
    }

    await logActivity(req.user!.userId, ActivityAction.PROFILE_CREATED, 'CandidateProfile', saved.id,
      `Created profile: ${firstName} ${lastName}`);

    const result = await profileRepo().findOne({
      where: { id: saved.id },
      relations: { tags: true, skillSubsections: { items: true }, workExperiences: true }
    });
    return res.status(201).json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/profiles/:id
router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await profileRepo().findOne({
      where: { id: req.params.id as string },
      relations: { tags: true, skillSubsections: { items: true }, workExperiences: true }
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const {
      firstName, lastName, email, phone, address, postCode, dob,
      linkedin, github, about, tagIds, skillSubsections, workExperiences
    } = req.body;

    // Update basic fields
    Object.assign(profile, {
      ...(firstName !== undefined && { firstName }),
      ...(lastName !== undefined && { lastName }),
      ...(email !== undefined && { email }),
      ...(phone !== undefined && { phone }),
      ...(address !== undefined && { address }),
      ...(postCode !== undefined && { postCode }),
      ...(dob !== undefined && { dob: dob ? new Date(dob) : null }),
      ...(linkedin !== undefined && { linkedin }),
      ...(github !== undefined && { github }),
      ...(about !== undefined && { about }),
    });

    // Update tags
    if (tagIds !== undefined) {
      profile.tags = tagIds.length > 0 ? await tagRepo().find({ where: { id: In(tagIds) } }) : [];
    }

    // Update skill subsections (replace all)
    if (skillSubsections !== undefined) {
      await subsectionRepo().delete({ candidateId: profile.id });
      for (const ss of skillSubsections) {
        const sub = subsectionRepo().create({
          name: ss.name, sortOrder: ss.sortOrder || 0, candidateId: profile.id
        });
        const savedSub = await subsectionRepo().save(sub);
        if (ss.items && ss.items.length > 0) {
          for (const item of ss.items) {
            await skillItemRepo().save(skillItemRepo().create({
              name: item.name, sortOrder: item.sortOrder || 0, subsectionId: savedSub.id
            }));
          }
        }
      }
    }

    // Update work experiences (replace all)
    if (workExperiences !== undefined) {
      await workExpRepo().delete({ candidateId: profile.id });
      for (const we of workExperiences) {
        await workExpRepo().save(workExpRepo().create({
          company: we.company, role: we.role, description: we.description,
          employmentType: we.employmentType, workSetup: we.workSetup,
          startDate: new Date(we.startDate),
          endDate: we.endDate ? new Date(we.endDate) : undefined,
          isCurrent: we.isCurrent || false,
          candidateId: profile.id
        }));
      }
    }

    // Recalculate completeness
    const updated = await profileRepo().findOne({
      where: { id: profile.id },
      relations: { tags: true, skillSubsections: { items: true }, workExperiences: true }
    });
    if (updated) {
      updated.completenessPercentage = calculateCompleteness(updated);
      await profileRepo().save(updated);
    }

    await logActivity(req.user!.userId, ActivityAction.PROFILE_UPDATED, 'CandidateProfile', profile.id,
      `Updated profile: ${profile.firstName} ${profile.lastName}`);

    const result = await profileRepo().findOne({
      where: { id: profile.id },
      relations: { tags: true, skillSubsections: { items: true }, workExperiences: true }
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/upload-cv
router.post('/:id/upload-cv', authenticate, upload.single('cv'), async (req: AuthRequest, res: Response) => {
  try {
    const profile = await profileRepo().findOne({ where: { id: req.params.id as string } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    profile.cvPath = req.file.filename;
    // Recalc completeness
    const full = await profileRepo().findOne({
      where: { id: profile.id },
      relations: { tags: true, skillSubsections: true, workExperiences: true }
    });
    if (full) {
      full.cvPath = req.file.filename;
      full.completenessPercentage = calculateCompleteness(full);
      await profileRepo().save(full);
    }

    return res.json({ cvPath: req.file.filename });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/approve (admin)
router.post('/:id/approve', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await profileRepo().findOne({ where: { id: req.params.id as string } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    profile.approvalStatus = ApprovalStatus.APPROVED;
    profile.approvedById = req.user!.userId;
    profile.rejectionReason = '';
    await profileRepo().save(profile);
    await logActivity(req.user!.userId, ActivityAction.PROFILE_APPROVED, 'CandidateProfile', profile.id,
      `Approved profile: ${profile.firstName} ${profile.lastName}`);
    return res.json(profile);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/reject (admin)
router.post('/:id/reject', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await profileRepo().findOne({ where: { id: req.params.id as string } });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    profile.approvalStatus = ApprovalStatus.REJECTED;
    profile.rejectionReason = req.body.reason || '';
    await profileRepo().save(profile);
    await logActivity(req.user!.userId, ActivityAction.PROFILE_REJECTED, 'CandidateProfile', profile.id,
      `Rejected profile: ${profile.firstName} ${profile.lastName} - ${req.body.reason}`);
    return res.json(profile);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;