import { Router } from 'express';
import { ShelterController } from '../controllers/ShelterController';
import { UserRole } from '../../../domain/entities/User';

export function createShelterRouter(
  controller: ShelterController,
  authenticate: ReturnType<typeof import('../middlewares/auth.middleware')['createAuthMiddleware']>,
  requireRole: typeof import('../middlewares/auth.middleware')['requireRole'],
): Router {
  const router = Router();

  // Public
  router.get('/', controller.list);
  router.get('/:id', controller.getById);

  // Shelter staff (register their shelter)
  router.post(
    '/',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF),
    controller.create,
  );

  // Admin only
  router.patch(
    '/:id/approve',
    authenticate,
    requireRole(UserRole.ADMIN),
    controller.approve,
  );

  return router;
}
