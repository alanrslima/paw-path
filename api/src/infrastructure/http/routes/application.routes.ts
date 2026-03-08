import { Router } from 'express';
import { ApplicationController } from '../controllers/ApplicationController';
import { UserRole } from '../../../domain/entities/User';

export function createApplicationRouter(
  controller: ApplicationController,
  authenticate: ReturnType<typeof import('../middlewares/auth.middleware')['createAuthMiddleware']>,
  requireRole: typeof import('../middlewares/auth.middleware')['requireRole'],
): Router {
  const router = Router();

  // Authenticated — scoped by role inside use case
  router.get('/', authenticate, controller.list);
  router.get('/:id', authenticate, controller.getById);

  // Adopter only
  router.post(
    '/',
    authenticate,
    requireRole(UserRole.ADOPTER),
    controller.submit,
  );

  router.patch(
    '/:id/withdraw',
    authenticate,
    requireRole(UserRole.ADOPTER),
    controller.withdraw,
  );

  // Shelter staff + Admin
  router.patch(
    '/:id/status',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF, UserRole.ADMIN),
    controller.review,
  );

  router.post(
    '/:id/appointments',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF, UserRole.ADMIN),
    controller.scheduleAppointment,
  );

  return router;
}
