// @ts-nocheck
import { Router, Response } from 'express';
import { AppDataSource } from '../database';
import { JobApplication, ApplicationNote, ApplicationStatus } from '../entities/JobApplication';
import { CandidateProfile, ApprovalStatus } from '../entities/CandidateProfile';
import { Tag } from '../entities/Tag';
import { authenticate, AuthRequest } from '../middleware/auth';
import { logActivity } from '../services/activityLog';
import { ActivityAction } from '../entities/ActivityLog';
import { In, Not } from 'typeorm';

const router = Router();
const appRepo = () => AppDataSource.getRepository(JobApplication);
const noteRepo = () => AppDataSource.getRepository(ApplicationNote);
const profileRepo = () => AppDataSource.getRepository(CandidateProfile);

// POST /api/applications/check-url - Duplicate check
router.post('/check-url', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { jobUrl } = req.body;
    const existing = await appRepo().find({
      where: { jobUrl },
      relations: { candidate: true, applier: true, jobTypeTag: true }
    });
    if (existing.length > 0) {
      return res.json({
        isDuplicate: true,
        existingApplications: existing.map(a => ({
          id: a.id,
          candidateId: a.candidateId,
          candidateName: `${a.candidate.firstName} ${a.candidate.lastName}`,
          applierName: `${a.applier.firstName} ${a.applier.lastName}`,
          appliedAt: a.createdAt,
          status: a.status,
        }))
      });
    }
    return res.json({ isDuplicate: false, existingApplications: [] });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/applications/start - Start a new application (timer starts)
router.post('/start', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { jobUrl, candidateId, companyName, roleName, jobTypeTagId, employmentType, workSetup } = req.body;

    // Check for exact duplicate (same URL + same candidate)
    const dup = await appRepo().findOne({ where: { jobUrl, candidateId } });
    if (dup) {
      return res.status(400).json({
        error: 'This candidate has already been applied to this job',
        existingApplicationId: dup.id
      });
    }

    // Verify candidate is approved
    const candidate = await profileRepo().findOne({ where: { id: candidateId } });
    if (!candidate || candidate.approvalStatus !== ApprovalStatus.APPROVED) {
      return res.status(400).json({ error: 'Candidate profile is not approved' });
    }

    const application = appRepo().create({
      jobUrl, candidateId, companyName, roleName, jobTypeTagId,
      employmentType, workSetup,
      applierId: req.user!.userId,
      timerStart: new Date(),
      status: ApplicationStatus.APPLIED,
      lastStatusChange: new Date(),
    });

    const saved = await appRepo().save(application);
    await logActivity(req.user!.userId, ActivityAction.APPLICATION_STARTED, 'JobApplication', saved.id,
      `Started application for ${candidate.firstName} ${candidate.lastName} at ${companyName}`);

    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/applications/:id/complete - Mark application complete (timer stops)
router.post('/:id/complete', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const app = await appRepo().findOne({ where: { id: req.params.id as string as string } });
    if (!app) return res.status(404).json({ error: 'Application not found' });

    app.timerEnd = new Date();
    app.durationSeconds = Math.round((app.timerEnd.getTime() - app.timerStart!.getTime()) / 1000);
    await appRepo().save(app);

    // Add note if provided
    if (req.body.note) {
      const note = noteRepo().create({
        content: req.body.note,
        applicationId: app.id,
        createdById: req.user!.userId,
      });
      await noteRepo().save(note);
    }

    await logActivity(req.user!.userId, ActivityAction.APPLICATION_COMPLETED, 'JobApplication', app.id,
      `Completed application in ${app.durationSeconds}s`);

    return res.json(app);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/:id/suggestions - Get matching profiles for same job
router.get('/:id/suggestions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const app = await appRepo().findOne({
      where: { id: req.params.id as string as string },
      relations: { jobTypeTag: true }
    });
    if (!app) return res.status(404).json({ error: 'Application not found' });

    // Find all approved profiles that share the same tag as the job type
    const matchingProfiles = await profileRepo()
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.tags', 'tag')
      .where('p.approvalStatus = :status', { status: ApprovalStatus.APPROVED })
      .andWhere('tag.id = :tagId', { tagId: app.jobTypeTagId })
      .getMany();

    // Exclude profiles already applied to this URL
    const existingApps = await appRepo().find({ where: { jobUrl: app.jobUrl } });
    const appliedProfileIds = new Set(existingApps.map(a => a.candidateId));

    const suggestions = matchingProfiles
      .filter(p => !appliedProfileIds.has(p.id))
      .map(p => ({
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        completenessPercentage: p.completenessPercentage,
        tags: p.tags,
      }));

    return res.json(suggestions);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications - List all applications (for current user or all for admin)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status, candidateId, applierId, page = '1', limit = '50' } = req.query;
    const qb = appRepo().createQueryBuilder('a')
      .leftJoinAndSelect('a.candidate', 'candidate')
      .leftJoinAndSelect('a.applier', 'applier')
      .leftJoinAndSelect('a.jobTypeTag', 'jobTypeTag')
      .leftJoinAndSelect('a.notes', 'notes');

    if (req.user!.role !== 'admin' && !applierId) {
      qb.andWhere('a.applierId = :uid', { uid: req.user!.userId });
    }
    if (applierId) qb.andWhere('a.applierId = :applierId', { applierId });
    if (status) qb.andWhere('a.status = :status', { status });
    if (candidateId) qb.andWhere('a.candidateId = :candidateId', { candidateId });

    qb.orderBy('a.createdAt', 'DESC')
      .skip((parseInt(page as string) - 1) * parseInt(limit as string))
      .take(parseInt(limit as string));

    const [items, total] = await qb.getManyAndCount();
    return res.json({ items, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const app = await appRepo().findOne({
      where: { id: req.params.id as string as string },
      relations: { candidate: { tags: true, skillSubsections: { items: true }, workExperiences: true }, applier: true, jobTypeTag: true, notes: { createdBy: true } }
    });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    return res.json(app);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH /api/applications/:id/status - Update status
router.patch('/:id/status', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const app = await appRepo().findOne({ where: { id: req.params.id as string as string } });
    if (!app) return res.status(404).json({ error: 'Application not found' });

    const oldStatus = app.status;
    app.status = status;
    app.lastStatusChange = new Date();
    await appRepo().save(app);

    await logActivity(req.user!.userId, ActivityAction.APPLICATION_STATUS_CHANGED, 'JobApplication', app.id,
      `Status changed from ${oldStatus} to ${status}`);

    return res.json(app);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/applications/:id/notes - Add a note
router.post('/:id/notes', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const app = await appRepo().findOne({ where: { id: req.params.id as string as string } });
    if (!app) return res.status(404).json({ error: 'Application not found' });

    const note = noteRepo().create({
      content: req.body.content,
      applicationId: app.id,
      createdById: req.user!.userId,
    });
    await noteRepo().save(note);
    await logActivity(req.user!.userId, ActivityAction.APPLICATION_NOTE_ADDED, 'JobApplication', app.id);

    return res.status(201).json(note);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/jobs/list - All unique jobs on the platform
router.get('/jobs/list', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { search, tagId, workSetup, employmentType } = req.query;

    const allApps = await appRepo().find({
      relations: { candidate: true, jobTypeTag: true, applier: true },
      order: { createdAt: 'DESC' }
    });

    // Group by jobUrl
    const jobMap = new Map<string, {
      jobUrl: string;
      companyName: string;
      roleName: string;
      jobTypeTag: any;
      employmentType: string;
      workSetup: string;
      firstAppliedAt: Date;
      applications: { id: string; candidateId: string; candidateName: string; applierName: string; status: string; createdAt: Date }[];
    }>();

    for (const app of allApps) {
      if (!jobMap.has(app.jobUrl)) {
        jobMap.set(app.jobUrl, {
          jobUrl: app.jobUrl,
          companyName: app.companyName,
          roleName: app.roleName,
          jobTypeTag: app.jobTypeTag,
          employmentType: app.employmentType,
          workSetup: app.workSetup,
          firstAppliedAt: app.createdAt,
          applications: [],
        });
      }
      jobMap.get(app.jobUrl)!.applications.push({
        id: app.id,
        candidateId: app.candidateId,
        candidateName: `${app.candidate.firstName} ${app.candidate.lastName}`,
        applierName: `${app.applier.firstName} ${app.applier.lastName}`,
        status: app.status,
        createdAt: app.createdAt,
      });
    }

    let jobs = Array.from(jobMap.values());

    // Filters
    if (search) {
      const s = (search as string).toLowerCase();
      jobs = jobs.filter(j => j.companyName.toLowerCase().includes(s) || j.roleName.toLowerCase().includes(s));
    }
    if (tagId) {
      jobs = jobs.filter(j => j.jobTypeTag?.id === tagId);
    }
    if (workSetup) {
      jobs = jobs.filter(j => j.workSetup === workSetup);
    }
    if (employmentType) {
      jobs = jobs.filter(j => j.employmentType === employmentType);
    }

    // Sort by most recent first
    jobs.sort((a, b) => new Date(b.firstAppliedAt).getTime() - new Date(a.firstAppliedAt).getTime());

    // Add status summary per job
    const result = jobs.map(job => {
      const statusCounts: Record<string, number> = {};
      for (const app of job.applications) {
        statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
      }
      return { ...job, totalApplications: job.applications.length, statusCounts };
    });

    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/matching-jobs - Cross-profile job discovery
router.get('/matching-jobs/list', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Get all jobs with their tags, then find profiles that match but haven't been applied
    const allApps = await appRepo().find({
      relations: { candidate: true, jobTypeTag: true, applier: true },
      order: { createdAt: 'DESC' }
    });

    // Group by jobUrl
    const jobMap = new Map<string, {
      jobUrl: string;
      companyName: string;
      roleName: string;
      jobTypeTag: any;
      employmentType: string;
      workSetup: string;
      appliedProfiles: { id: string; name: string; applierName: string }[];
    }>();

    for (const app of allApps) {
      if (!jobMap.has(app.jobUrl)) {
        jobMap.set(app.jobUrl, {
          jobUrl: app.jobUrl,
          companyName: app.companyName,
          roleName: app.roleName,
          jobTypeTag: app.jobTypeTag,
          employmentType: app.employmentType,
          workSetup: app.workSetup,
          appliedProfiles: [],
        });
      }
      jobMap.get(app.jobUrl)!.appliedProfiles.push({
        id: app.candidateId,
        name: `${app.candidate.firstName} ${app.candidate.lastName}`,
        applierName: `${app.applier.firstName} ${app.applier.lastName}`,
      });
    }

    // For each job, find matching profiles not yet applied
    const result = [];
    for (const [url, job] of jobMap) {
      const appliedIds = job.appliedProfiles.map(p => p.id);
      const matchingProfiles = await profileRepo()
        .createQueryBuilder('p')
        .leftJoinAndSelect('p.tags', 'tag')
        .where('p.approvalStatus = :status', { status: ApprovalStatus.APPROVED })
        .andWhere('tag.id = :tagId', { tagId: job.jobTypeTag.id })
        .getMany();

      const unapplied = matchingProfiles.filter(p => !appliedIds.includes(p.id));
      if (unapplied.length > 0) {
        result.push({
          ...job,
          unappliedProfiles: unapplied.map(p => ({
            id: p.id,
            name: `${p.firstName} ${p.lastName}`,
            completenessPercentage: p.completenessPercentage,
          }))
        });
      }
    }

    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/stale - Get stale applications (3+ days no update)
router.get('/stale/list', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const qb = appRepo().createQueryBuilder('a')
      .leftJoinAndSelect('a.candidate', 'candidate')
      .leftJoinAndSelect('a.jobTypeTag', 'jobTypeTag')
      .where('a.lastStatusChange < :date', { date: threeDaysAgo })
      .andWhere('a.status NOT IN (:...finalStatuses)', {
        finalStatuses: [ApplicationStatus.LANDED, ApplicationStatus.FAILED]
      });

    if (req.user!.role !== 'admin') {
      qb.andWhere('a.applierId = :uid', { uid: req.user!.userId });
    }

    const stale = await qb.orderBy('a.lastStatusChange', 'ASC').getMany();
    return res.json(stale);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;