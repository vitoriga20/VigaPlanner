import { Log } from '../models';

export async function addLog(options: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: unknown;
}): Promise<void> {
  await Log.create({
    userId: options.userId,
    action: options.action,
    entityType: options.entityType,
    entityId: options.entityId,
    details: options.details
  });
}

