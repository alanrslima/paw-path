import { Queue } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import {
  INotificationService,
  EmailPayload,
  InAppNotificationPayload,
} from '../../application/services/INotificationService';
import { logger } from '../http/middlewares/logger';

export interface EmailJobData extends EmailPayload {}
export interface InAppJobData extends InAppNotificationPayload {}

export class BullMQNotificationService implements INotificationService {
  constructor(
    private readonly emailQueue: Queue<EmailJobData>,
    private readonly prisma: PrismaClient,
  ) {}

  async sendEmail(payload: EmailPayload): Promise<void> {
    await this.emailQueue.add('send-email', payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 500 },
    });
    logger.info({ to: payload.to, template: payload.templateName }, 'Email job enqueued');
  }

  async sendInApp(payload: InAppNotificationPayload): Promise<void> {
    // Write directly to DB (in-app is synchronous and lightweight)
    await this.prisma.notification.create({
      data: {
        id: uuidv4(),
        userId: payload.userId,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        isRead: false,
      },
    });
    logger.info({ userId: payload.userId, type: payload.type }, 'In-app notification created');
  }
}
