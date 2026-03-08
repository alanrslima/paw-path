import { Router } from 'express';
import { AdminController } from '../controllers/AdminController';
import { NotificationController } from '../controllers/NotificationController';
import { UserRole } from '../../../domain/entities/User';

export function createAdminRouter(
  controller: AdminController,
  authenticate: ReturnType<typeof import('../middlewares/auth.middleware')['createAuthMiddleware']>,
  requireRole: typeof import('../middlewares/auth.middleware')['requireRole'],
): Router {
  const router = Router();
  const adminOnly = [authenticate, requireRole(UserRole.ADMIN)];

  router.get('/stats', ...adminOnly, controller.getStats);
  router.get('/users', ...adminOnly, controller.listUsers);
  router.patch('/users/:id/role', ...adminOnly, controller.changeUserRole);
  router.patch('/users/:id/deactivate', ...adminOnly, controller.deactivateUser);

  return router;
}

export function createNotificationRouter(
  controller: NotificationController,
  authenticate: ReturnType<typeof import('../middlewares/auth.middleware')['createAuthMiddleware']>,
): Router {
  const router = Router();

  router.get('/', authenticate, controller.list);
  router.patch('/read-all', authenticate, controller.markAllAsRead);
  router.patch('/:id/read', authenticate, controller.markAsRead);

  return router;
}
