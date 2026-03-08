import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { NotFoundError, ForbiddenError } from '../../../application/errors/AppError';
import { sendSuccess } from '../middlewares/response';

export class NotificationController {
  constructor(private readonly prisma: PrismaClient) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page = '1', pageSize = '20', unreadOnly } = req.query;
      const skip = (Number(page) - 1) * Number(pageSize);

      const where = {
        userId: req.user!.userId,
        ...(unreadOnly === 'true' && { isRead: false }),
      };

      const [notifications, total] = await Promise.all([
        this.prisma.notification.findMany({
          where,
          skip,
          take: Number(pageSize),
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.notification.count({ where }),
      ]);

      const unreadCount = await this.prisma.notification.count({
        where: { userId: req.user!.userId, isRead: false },
      });

      sendSuccess(res, notifications, 200, {
        page: Number(page),
        pageSize: Number(pageSize),
        total,
        totalPages: Math.ceil(total / Number(pageSize)),
        unreadCount,
      });
    } catch (err) {
      next(err);
    }
  };

  markAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const notification = await this.prisma.notification.findUnique({
        where: { id: req.params.id },
      });

      if (!notification) throw new NotFoundError('Notification', req.params.id);
      if (notification.userId !== req.user!.userId) {
        throw new ForbiddenError('You can only mark your own notifications as read');
      }

      const updated = await this.prisma.notification.update({
        where: { id: req.params.id },
        data: { isRead: true },
      });

      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  };

  markAllAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { count } = await this.prisma.notification.updateMany({
        where: { userId: req.user!.userId, isRead: false },
        data: { isRead: true },
      });

      sendSuccess(res, { updated: count });
    } catch (err) {
      next(err);
    }
  };
}
