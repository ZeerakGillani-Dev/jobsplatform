const express = require('express');
const { Op } = require('sequelize');
const sequelize = require('../database');
const { JobApplication, CandidateProfile, User, Tag, SupportTicket, FeatureRequest } = require('../entities/models');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/applier', authenticate, async (req, res) => {
  try {
    const { from, to } = req.query;
    const where = { applierId: req.user.userId };
    if (from) where.createdAt = { ...where.createdAt, [Op.gte]: new Date(from) };
    if (to) where.createdAt = { ...where.createdAt, [Op.lte]: new Date(to) };

    const applications = await JobApplication.findAll({ where });

    const totalApplications = applications.length;
    const uniqueProfiles = new Set(applications.map(a => a.candidateId)).size;
    const uniqueJobs = new Set(applications.map(a => a.jobUrl)).size;
    const completedApps = applications.filter(a => a.durationSeconds);
    const avgTime = completedApps.length > 0 ? Math.round(completedApps.reduce((s, a) => s + a.durationSeconds, 0) / completedApps.length) : 0;
    const landed = applications.filter(a => a.status === 'landed').length;
    const failed = applications.filter(a => a.status === 'failed').length;
    const closed = landed + failed;
    const successRate = closed > 0 ? Math.round((landed / closed) * 100) : 0;

    const statusBreakdown = {};
    ['applied', 'initial_interview', 'round_1', 'round_2', 'technical_round', 'final_round', 'landed', 'failed'].forEach(s => {
      statusBreakdown[s] = applications.filter(a => a.status === s).length;
    });

    const byDay = {};
    applications.forEach(a => {
      const day = a.createdAt.toISOString().split('T')[0];
      byDay[day] = (byDay[day] || 0) + 1;
    });

    const threeDaysAgo = new Date(Date.now() - 3 * 86400000);
    const staleCount = applications.filter(a =>
      a.lastStatusChange && new Date(a.lastStatusChange) < threeDaysAgo &&
      !['landed', 'failed'].includes(a.status)
    ).length;

    return res.json({ totalApplications, uniqueProfiles, uniqueJobs, avgTime, successRate, landed, failed, statusBreakdown, byDay, staleCount });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/admin', authenticate, requireAdmin, async (req, res) => {
  try {
    const { from, to } = req.query;
    const where = {};
    if (from) where.createdAt = { ...where.createdAt, [Op.gte]: new Date(from) };
    if (to) where.createdAt = { ...where.createdAt, [Op.lte]: new Date(to) };

    const applications = await JobApplication.findAll({
      where,
      include: [
        { model: User, as: 'applier', attributes: ['id', 'firstName', 'lastName'] },
        { model: CandidateProfile, as: 'candidate', attributes: ['id', 'firstName', 'lastName'] },
        { model: Tag, as: 'jobTypeTag' },
      ],
    });

    const totalApplications = applications.length;
    const uniqueProfiles = new Set(applications.map(a => a.candidateId)).size;
    const uniqueJobs = new Set(applications.map(a => a.jobUrl)).size;
    const landed = applications.filter(a => a.status === 'landed').length;
    const failed = applications.filter(a => a.status === 'failed').length;
    const closed = landed + failed;
    const successRate = closed > 0 ? Math.round((landed / closed) * 100) : 0;

    const statusBreakdown = {};
    ['applied', 'initial_interview', 'round_1', 'round_2', 'technical_round', 'final_round', 'landed', 'failed'].forEach(s => {
      statusBreakdown[s] = applications.filter(a => a.status === s).length;
    });

    const applierMap = new Map();
    applications.forEach(app => {
      if (!applierMap.has(app.applierId)) applierMap.set(app.applierId, { name: `${app.applier.firstName} ${app.applier.lastName}`, count: 0, totalTime: 0, completedCount: 0 });
      const e = applierMap.get(app.applierId);
      e.count++;
      if (app.durationSeconds) { e.totalTime += app.durationSeconds; e.completedCount++; }
    });
    const perApplier = Array.from(applierMap.entries()).map(([id, d]) => ({
      id, name: d.name, applications: d.count, avgTime: d.completedCount > 0 ? Math.round(d.totalTime / d.completedCount) : 0
    })).sort((a, b) => b.applications - a.applications);

    const jobTypeMap = new Map();
    applications.forEach(a => { const n = a.jobTypeTag?.name || 'Unknown'; jobTypeMap.set(n, (jobTypeMap.get(n) || 0) + 1); });
    const topJobTypes = Array.from(jobTypeMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

    const companyMap = new Map();
    applications.forEach(a => { companyMap.set(a.companyName, (companyMap.get(a.companyName) || 0) + 1); });
    const topCompanies = Array.from(companyMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10);

    const byDay = {};
    applications.forEach(a => { const day = a.createdAt.toISOString().split('T')[0]; byDay[day] = (byDay[day] || 0) + 1; });

    const pendingProfiles = await CandidateProfile.count({ where: { approvalStatus: 'pending' } });
    const openTickets = await SupportTicket.count({ where: { status: 'open' } });
    const openRequests = await FeatureRequest.count({ where: { status: 'open' } });

    return res.json({ totalApplications, uniqueProfiles, uniqueJobs, successRate, landed, failed, statusBreakdown, perApplier, topJobTypes, topCompanies, byDay, pendingProfiles, openTickets, openRequests });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
