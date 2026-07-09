const express = require('express');
const { Op } = require('sequelize');
const { JobApplication, ApplicationNote, CandidateProfile, Tag, User, SkillSubsection, SkillItem, WorkExperience } = require('../entities/models');
const { authenticate } = require('../middleware/auth');
const { logActivity } = require('../services/activityLog');

const router = express.Router();

const APP_INCLUDE = [
  { model: CandidateProfile, as: 'candidate', include: [{ model: Tag, as: 'tags' }] },
  { model: User, as: 'applier', attributes: ['id', 'firstName', 'lastName'] },
  { model: Tag, as: 'jobTypeTag' },
  { model: ApplicationNote, as: 'notes', include: [{ model: User, as: 'createdBy', attributes: ['id', 'firstName', 'lastName'] }] },
];

// POST /api/applications/check-url
router.post('/check-url', authenticate, async (req, res) => {
  try {
    const { jobUrl } = req.body;
    const existing = await JobApplication.findAll({
      where: { jobUrl },
      include: [
        { model: CandidateProfile, as: 'candidate', attributes: ['id', 'firstName', 'lastName'] },
        { model: User, as: 'applier', attributes: ['id', 'firstName', 'lastName'] },
      ],
    });
    if (existing.length > 0) {
      return res.json({
        isDuplicate: true,
        existingApplications: existing.map(a => ({
          id: a.id, candidateId: a.candidateId,
          candidateName: `${a.candidate.firstName} ${a.candidate.lastName}`,
          applierName: `${a.applier.firstName} ${a.applier.lastName}`,
          appliedAt: a.createdAt, status: a.status,
        }))
      });
    }
    return res.json({ isDuplicate: false, existingApplications: [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/applications/start
router.post('/start', authenticate, async (req, res) => {
  try {
    const { jobUrl, candidateId, companyName, roleName, jobTypeTagId, employmentType, workSetup } = req.body;
    const dup = await JobApplication.findOne({ where: { jobUrl, candidateId } });
    if (dup) return res.status(400).json({ error: 'This candidate has already been applied to this job' });

    const candidate = await CandidateProfile.findByPk(candidateId);
    if (!candidate || candidate.approvalStatus !== 'approved') return res.status(400).json({ error: 'Candidate profile is not approved' });

    const app = await JobApplication.create({
      jobUrl, candidateId, companyName, roleName, jobTypeTagId, employmentType, workSetup,
      applierId: req.user.userId, timerStart: new Date(), status: 'applied', lastStatusChange: new Date(),
    });
    await logActivity(req.user.userId, 'application_started', 'JobApplication', app.id, `Started for ${candidate.firstName} ${candidate.lastName} at ${companyName}`);
    return res.status(201).json(app);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/applications/:id/complete
router.post('/:id/complete', authenticate, async (req, res) => {
  try {
    const app = await JobApplication.findByPk(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found' });
    const now = new Date();
    app.timerEnd = now;
    app.durationSeconds = Math.round((now.getTime() - new Date(app.timerStart).getTime()) / 1000);
    await app.save();

    if (req.body.note) {
      await ApplicationNote.create({ content: req.body.note, applicationId: app.id, createdById: req.user.userId });
    }
    await logActivity(req.user.userId, 'application_completed', 'JobApplication', app.id, `Completed in ${app.durationSeconds}s`);
    return res.json(app);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/:id/suggestions
router.get('/:id/suggestions', authenticate, async (req, res) => {
  try {
    const app = await JobApplication.findByPk(req.params.id, { include: [{ model: Tag, as: 'jobTypeTag' }] });
    if (!app) return res.status(404).json({ error: 'Application not found' });

    const matchingProfiles = await CandidateProfile.findAll({
      where: { approvalStatus: 'approved' },
      include: [{ model: Tag, as: 'tags', where: { id: app.jobTypeTagId }, required: true }],
    });

    const existingApps = await JobApplication.findAll({ where: { jobUrl: app.jobUrl }, attributes: ['candidateId'] });
    const appliedIds = new Set(existingApps.map(a => a.candidateId));

    const suggestions = matchingProfiles
      .filter(p => !appliedIds.has(p.id))
      .map(p => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, completenessPercentage: p.completenessPercentage, tags: p.tags }));

    return res.json(suggestions);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, candidateId, applierId, page = '1', limit = '50' } = req.query;
    const where = {};

    if (req.user.role !== 'admin' && !applierId) where.applierId = req.user.userId;
    if (applierId) where.applierId = applierId;
    if (status) where.status = status;
    if (candidateId) where.candidateId = candidateId;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { rows: items, count: total } = await JobApplication.findAndCountAll({
      where, include: APP_INCLUDE, order: [['createdAt', 'DESC']], limit: parseInt(limit), offset,
    });
    return res.json({ items, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/jobs/list
router.get('/jobs/list', authenticate, async (req, res) => {
  try {
    const allApps = await JobApplication.findAll({
      include: [
        { model: CandidateProfile, as: 'candidate', attributes: ['id', 'firstName', 'lastName'] },
        { model: Tag, as: 'jobTypeTag' },
        { model: User, as: 'applier', attributes: ['id', 'firstName', 'lastName'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const jobMap = new Map();
    for (const app of allApps) {
      if (!jobMap.has(app.jobUrl)) {
        jobMap.set(app.jobUrl, {
          jobUrl: app.jobUrl, companyName: app.companyName, roleName: app.roleName,
          jobTypeTag: app.jobTypeTag, employmentType: app.employmentType, workSetup: app.workSetup,
          firstAppliedAt: app.createdAt, applications: [],
        });
      }
      jobMap.get(app.jobUrl).applications.push({
        id: app.id, candidateId: app.candidateId,
        candidateName: `${app.candidate.firstName} ${app.candidate.lastName}`,
        applierName: `${app.applier.firstName} ${app.applier.lastName}`,
        status: app.status, createdAt: app.createdAt,
      });
    }

    let jobs = Array.from(jobMap.values());
    const { search, tagId, workSetup, employmentType } = req.query;
    if (search) { const s = search.toLowerCase(); jobs = jobs.filter(j => j.companyName.toLowerCase().includes(s) || j.roleName.toLowerCase().includes(s)); }
    if (tagId) jobs = jobs.filter(j => j.jobTypeTag?.id === tagId);
    if (workSetup) jobs = jobs.filter(j => j.workSetup === workSetup);
    if (employmentType) jobs = jobs.filter(j => j.employmentType === employmentType);

    jobs.sort((a, b) => new Date(b.firstAppliedAt) - new Date(a.firstAppliedAt));
    const result = jobs.map(job => {
      const statusCounts = {};
      job.applications.forEach(a => { statusCounts[a.status] = (statusCounts[a.status] || 0) + 1; });
      return { ...job, totalApplications: job.applications.length, statusCounts };
    });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/matching-jobs/list
router.get('/matching-jobs/list', authenticate, async (req, res) => {
  try {
    const allApps = await JobApplication.findAll({
      include: [
        { model: CandidateProfile, as: 'candidate', attributes: ['id', 'firstName', 'lastName'] },
        { model: Tag, as: 'jobTypeTag' },
        { model: User, as: 'applier', attributes: ['id', 'firstName', 'lastName'] },
      ],
    });

    const jobMap = new Map();
    for (const app of allApps) {
      if (!jobMap.has(app.jobUrl)) {
        jobMap.set(app.jobUrl, {
          jobUrl: app.jobUrl, companyName: app.companyName, roleName: app.roleName,
          jobTypeTag: app.jobTypeTag, employmentType: app.employmentType, workSetup: app.workSetup,
          appliedProfiles: [],
        });
      }
      jobMap.get(app.jobUrl).appliedProfiles.push({
        id: app.candidateId,
        name: `${app.candidate.firstName} ${app.candidate.lastName}`,
        applierName: `${app.applier.firstName} ${app.applier.lastName}`,
      });
    }

    const result = [];
    for (const [url, job] of jobMap) {
      const appliedIds = job.appliedProfiles.map(p => p.id);
      const matching = await CandidateProfile.findAll({
        where: { approvalStatus: 'approved', id: { [Op.notIn]: appliedIds } },
        include: [{ model: Tag, as: 'tags', where: { id: job.jobTypeTag.id }, required: true }],
      });
      if (matching.length > 0) {
        result.push({ ...job, unappliedProfiles: matching.map(p => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, completenessPercentage: p.completenessPercentage })) });
      }
    }
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/stale/list
router.get('/stale/list', authenticate, async (req, res) => {
  try {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const where = {
      lastStatusChange: { [Op.lt]: threeDaysAgo },
      status: { [Op.notIn]: ['landed', 'failed'] },
    };
    if (req.user.role !== 'admin') where.applierId = req.user.userId;
    const stale = await JobApplication.findAll({
      where,
      include: [{ model: CandidateProfile, as: 'candidate' }, { model: Tag, as: 'jobTypeTag' }],
      order: [['lastStatusChange', 'ASC']],
    });
    return res.json(stale);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const app = await JobApplication.findByPk(req.params.id, {
      include: [
        { model: CandidateProfile, as: 'candidate', include: [
          { model: Tag, as: 'tags' },
          { model: SkillSubsection, as: 'skillSubsections', include: [{ model: SkillItem, as: 'items' }] },
          { model: WorkExperience, as: 'workExperiences' },
        ]},
        { model: User, as: 'applier', attributes: ['id', 'firstName', 'lastName'] },
        { model: Tag, as: 'jobTypeTag' },
        { model: ApplicationNote, as: 'notes', include: [{ model: User, as: 'createdBy', attributes: ['id', 'firstName', 'lastName'] }] },
      ],
    });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    return res.json(app);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH /api/applications/:id/status
router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const app = await JobApplication.findByPk(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found' });
    const oldStatus = app.status;
    app.status = req.body.status;
    app.lastStatusChange = new Date();
    await app.save();
    await logActivity(req.user.userId, 'application_status_changed', 'JobApplication', app.id, `${oldStatus} → ${req.body.status}`);
    return res.json(app);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/applications/:id/notes
router.post('/:id/notes', authenticate, async (req, res) => {
  try {
    const app = await JobApplication.findByPk(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found' });
    const note = await ApplicationNote.create({ content: req.body.content, applicationId: app.id, createdById: req.user.userId });
    await logActivity(req.user.userId, 'application_note_added', 'JobApplication', app.id);
    return res.status(201).json(note);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
