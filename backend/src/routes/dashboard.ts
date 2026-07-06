// @ts-nocheck
import { Router, Response } from 'express';
import { AppDataSource } from '../database';
import { JobApplication, ApplicationStatus } from '../entities/JobApplication';
import { CandidateProfile, ApprovalStatus } from '../entities/CandidateProfile';
import { User, UserRole } from '../entities/User';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { FeatureRequest } from '../entities/Ticket';
import { SupportTicket } from '../entities/Ticket';

const router = Router();
const appRepo = () => AppDataSource.getRepository(JobApplication);
const profileRepo = () => AppDataSource.getRepository(CandidateProfile);
const userRepo = () => AppDataSource.getRepository(User);

// GET /api/dashboard/applier - Applier personal dashboard
router.get('/applier', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { from, to } = req.query;
    const userId = req.user!.userId;

    let qb = appRepo().createQueryBuilder('a')
      .where('a.applierId = :uid', { uid: userId });

    if (from) qb.andWhere('a.createdAt >= :from', { from: new Date(from as string) });
    if (to) qb.andWhere('a.createdAt <= :to', { to: new Date(to as string) });

    const applications = await qb.getMany();

    const totalApplications = applications.length;
    const uniqueProfiles = new Set(applications.map(a => a.candidateId)).size;
    const uniqueJobs = new Set(applications.map(a => a.jobUrl)).size;

    const completedApps = applications.filter(a => a.durationSeconds);
    const avgTime = completedApps.length > 0
      ? Math.round(completedApps.reduce((sum, a) => sum + (a.durationSeconds || 0), 0) / completedApps.length)
      : 0;

    const landed = applications.filter(a => a.status === ApplicationStatus.LANDED).length;
    const failed = applications.filter(a => a.status === ApplicationStatus.FAILED).length;
    const closed = landed + failed;
    const successRate = closed > 0 ? Math.round((landed / closed) * 100) : 0;

    // Status breakdown
    const statusBreakdown: Record<string, number> = {};
    for (const s of Object.values(ApplicationStatus)) {
      statusBreakdown[s] = applications.filter(a => a.status === s).length;
    }

    // Applications over time (by day)
    const byDay: Record<string, number> = {};
    for (const app of applications) {
      const day = app.createdAt.toISOString().split('T')[0];
      byDay[day] = (byDay[day] || 0) + 1;
    }

    // Stale count
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    const staleCount = applications.filter(a =>
      a.lastStatusChange && a.lastStatusChange < threeDaysAgo &&
      a.status !== ApplicationStatus.LANDED && a.status !== ApplicationStatus.FAILED
    ).length;

    return res.json({
      totalApplications, uniqueProfiles, uniqueJobs, avgTime,
      successRate, landed, failed, statusBreakdown, byDay, staleCount
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/admin - Admin global dashboard
router.get('/admin', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { from, to } = req.query;

    let qb = appRepo().createQueryBuilder('a')
      .leftJoinAndSelect('a.applier', 'applier')
      .leftJoinAndSelect('a.candidate', 'candidate')
      .leftJoinAndSelect('a.jobTypeTag', 'jobTypeTag');

    if (from) qb.andWhere('a.createdAt >= :from', { from: new Date(from as string) });
    if (to) qb.andWhere('a.createdAt <= :to', { to: new Date(to as string) });

    const applications = await qb.getMany();

    const totalApplications = applications.length;
    const uniqueProfiles = new Set(applications.map(a => a.candidateId)).size;
    const uniqueJobs = new Set(applications.map(a => a.jobUrl)).size;

    // Per-applier stats
    const applierMap = new Map<string, { name: string; count: number; totalTime: number; completedCount: number }>();
    for (const app of applications) {
      const key = app.applierId;
      if (!applierMap.has(key)) {
        applierMap.set(key, {
          name: `${app.applier.firstName} ${app.applier.lastName}`,
          count: 0, totalTime: 0, completedCount: 0
        });
      }
      const entry = applierMap.get(key)!;
      entry.count++;
      if (app.durationSeconds) {
        entry.totalTime += app.durationSeconds;
        entry.completedCount++;
      }
    }
    const perApplier = Array.from(applierMap.entries()).map(([id, data]) => ({
      id, name: data.name, applications: data.count,
      avgTime: data.completedCount > 0 ? Math.round(data.totalTime / data.completedCount) : 0
    })).sort((a, b) => b.applications - a.applications);

    // Status breakdown
    const statusBreakdown: Record<string, number> = {};
    for (const s of Object.values(ApplicationStatus)) {
      statusBreakdown[s] = applications.filter(a => a.status === s).length;
    }

    // Top job types
    const jobTypeMap = new Map<string, number>();
    for (const app of applications) {
      const name = app.jobTypeTag?.name || 'Unknown';
      jobTypeMap.set(name, (jobTypeMap.get(name) || 0) + 1);
    }
    const topJobTypes = Array.from(jobTypeMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Top companies
    const companyMap = new Map<string, number>();
    for (const app of applications) {
      companyMap.set(app.companyName, (companyMap.get(app.companyName) || 0) + 1);
    }
    const topCompanies = Array.from(companyMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Pending items
    const pendingProfiles = await profileRepo().count({ where: { approvalStatus: ApprovalStatus.PENDING } });
    const openTickets = await AppDataSource.getRepository(SupportTicket).count({ where: { status: 'open' as any } });
    const openRequests = await AppDataSource.getRepository(FeatureRequest).count({ where: { status: 'open' as any } });

    // By day
    const byDay: Record<string, number> = {};
    for (const app of applications) {
      const day = app.createdAt.toISOString().split('T')[0];
      byDay[day] = (byDay[day] || 0) + 1;
    }

    const landed = applications.filter(a => a.status === ApplicationStatus.LANDED).length;
    const failed = applications.filter(a => a.status === ApplicationStatus.FAILED).length;
    const closed = landed + failed;
    const successRate = closed > 0 ? Math.round((landed / closed) * 100) : 0;

    return res.json({
      totalApplications, uniqueProfiles, uniqueJobs, successRate, landed, failed,
      statusBreakdown, perApplier, topJobTypes, topCompanies, byDay,
      pendingProfiles, openTickets, openRequests
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
