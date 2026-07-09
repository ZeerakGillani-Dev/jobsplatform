const express = require('express');
const multer = require('multer');
const path = require('path');
const { CandidateProfile, Tag, SkillSubsection, SkillItem, WorkExperience, User, CandidateTag } = require('../entities/models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../services/activityLog');
const { calculateCompleteness } = require('../services/completeness');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (_req, file, cb) => cb(null, `cv-${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const PROFILE_INCLUDE = [
  { model: Tag, as: 'tags' },
  { model: SkillSubsection, as: 'skillSubsections', include: [{ model: SkillItem, as: 'items' }] },
  { model: WorkExperience, as: 'workExperiences' },
  { model: User, as: 'createdBy', attributes: ['id', 'firstName', 'lastName'] },
];

async function recalcCompleteness(profileId) {
  const profile = await CandidateProfile.findByPk(profileId, {
    include: [
      { model: Tag, as: 'tags' },
      { model: SkillSubsection, as: 'skillSubsections' },
      { model: WorkExperience, as: 'workExperiences' },
    ]
  });
  if (profile) {
    profile.completenessPercentage = calculateCompleteness(profile);
    await profile.save();
  }
  return profile;
}

// GET /api/profiles
router.get('/', authenticate, async (req, res) => {
  try {
    const where = {};
    if (req.query.status) {
      where.approvalStatus = req.query.status;
    } else if (req.user.role !== 'admin') {
      const { Op } = require('sequelize');
      where.approvalStatus = { [Op.ne]: 'rejected' };
    }

    const profiles = await CandidateProfile.findAll({
      where,
      include: PROFILE_INCLUDE,
      order: [['createdAt', 'DESC']],
    });
    return res.json(profiles);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/profiles/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const profile = await CandidateProfile.findByPk(req.params.id, {
      include: [...PROFILE_INCLUDE, { model: User, as: 'approvedBy', attributes: ['id', 'firstName', 'lastName'] }],
    });
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    return res.json(profile);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles
router.post('/', authenticate, async (req, res) => {
  try {
    const { firstName, lastName, email, phone, address, postCode, dob, linkedin, github, about, tagIds, skillSubsections, workExperiences } = req.body;
    const isAdmin = req.user.role === 'admin';

    const profile = await CandidateProfile.create({
      firstName, lastName, email, phone, address, postCode,
      dob: dob || null, linkedin, github, about,
      createdById: req.user.userId,
      approvalStatus: isAdmin ? 'approved' : 'pending',
      approvedById: isAdmin ? req.user.userId : null,
    });

    // Tags
    if (tagIds && tagIds.length > 0) {
      await profile.setTags(tagIds);
    }

    // Skills
    if (skillSubsections && skillSubsections.length > 0) {
      for (const ss of skillSubsections) {
        if (!ss.name) continue;
        const sub = await SkillSubsection.create({ name: ss.name, sortOrder: ss.sortOrder || 0, candidateId: profile.id });
        if (ss.items && ss.items.length > 0) {
          for (const item of ss.items) {
            if (!item.name) continue;
            await SkillItem.create({ name: item.name, sortOrder: item.sortOrder || 0, subsectionId: sub.id });
          }
        }
      }
    }

    // Work experience
    if (workExperiences && workExperiences.length > 0) {
      for (const we of workExperiences) {
        if (!we.company || !we.role) continue;
        await WorkExperience.create({
          company: we.company, role: we.role, description: we.description,
          employmentType: we.employmentType, workSetup: we.workSetup,
          startDate: we.startDate, endDate: we.endDate || null,
          isCurrent: we.isCurrent || false, candidateId: profile.id,
        });
      }
    }

    await recalcCompleteness(profile.id);
    await logActivity(req.user.userId, 'profile_created', 'CandidateProfile', profile.id, `Created profile: ${firstName} ${lastName}`);

    const result = await CandidateProfile.findByPk(profile.id, { include: PROFILE_INCLUDE });
    return res.status(201).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/profiles/:id
router.put('/:id', authenticate, async (req, res) => {
  try {
    const profile = await CandidateProfile.findByPk(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const { firstName, lastName, email, phone, address, postCode, dob, linkedin, github, about, tagIds, skillSubsections, workExperiences } = req.body;

    await profile.update({
      ...(firstName !== undefined && { firstName }),
      ...(lastName !== undefined && { lastName }),
      ...(email !== undefined && { email }),
      ...(phone !== undefined && { phone }),
      ...(address !== undefined && { address }),
      ...(postCode !== undefined && { postCode }),
      ...(dob !== undefined && { dob: dob || null }),
      ...(linkedin !== undefined && { linkedin }),
      ...(github !== undefined && { github }),
      ...(about !== undefined && { about }),
    });

    if (tagIds !== undefined) {
      await profile.setTags(tagIds);
    }

    if (skillSubsections !== undefined) {
      await SkillSubsection.destroy({ where: { candidateId: profile.id } });
      for (const ss of skillSubsections) {
        if (!ss.name) continue;
        const sub = await SkillSubsection.create({ name: ss.name, sortOrder: ss.sortOrder || 0, candidateId: profile.id });
        if (ss.items) {
          for (const item of ss.items) {
            if (!item.name) continue;
            await SkillItem.create({ name: item.name, sortOrder: item.sortOrder || 0, subsectionId: sub.id });
          }
        }
      }
    }

    if (workExperiences !== undefined) {
      await WorkExperience.destroy({ where: { candidateId: profile.id } });
      for (const we of workExperiences) {
        if (!we.company || !we.role) continue;
        await WorkExperience.create({
          company: we.company, role: we.role, description: we.description,
          employmentType: we.employmentType, workSetup: we.workSetup,
          startDate: we.startDate, endDate: we.endDate || null,
          isCurrent: we.isCurrent || false, candidateId: profile.id,
        });
      }
    }

    await recalcCompleteness(profile.id);
    await logActivity(req.user.userId, 'profile_updated', 'CandidateProfile', profile.id, `Updated profile: ${profile.firstName} ${profile.lastName}`);

    const result = await CandidateProfile.findByPk(profile.id, { include: PROFILE_INCLUDE });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/upload-cv
router.post('/:id/upload-cv', authenticate, upload.single('cv'), async (req, res) => {
  try {
    const profile = await CandidateProfile.findByPk(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    profile.cvPath = req.file.filename;
    await profile.save();
    await recalcCompleteness(profile.id);
    return res.json({ cvPath: req.file.filename });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/approve
router.post('/:id/approve', authenticate, requireAdmin, async (req, res) => {
  try {
    const profile = await CandidateProfile.findByPk(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    await profile.update({ approvalStatus: 'approved', approvedById: req.user.userId, rejectionReason: null });
    await logActivity(req.user.userId, 'profile_approved', 'CandidateProfile', profile.id, `Approved profile: ${profile.firstName} ${profile.lastName}`);
    return res.json(profile);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/reject
router.post('/:id/reject', authenticate, requireAdmin, async (req, res) => {
  try {
    const profile = await CandidateProfile.findByPk(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    await profile.update({ approvalStatus: 'rejected', rejectionReason: req.body.reason || '' });
    await logActivity(req.user.userId, 'profile_rejected', 'CandidateProfile', profile.id, `Rejected: ${req.body.reason}`);
    return res.json(profile);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
