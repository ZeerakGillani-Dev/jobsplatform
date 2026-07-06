import { AppDataSource } from '../database';
import { ActivityLog, ActivityAction } from '../entities/ActivityLog';

const repo = () => AppDataSource.getRepository(ActivityLog);

export async function logActivity(
  userId: string,
  action: ActivityAction,
  entityType?: string,
  entityId?: string,
  details?: string
): Promise<void> {
  const log = repo().create({
    userId,
    action,
    entityType,
    entityId,
    details,
  });
  await repo().save(log);
}
