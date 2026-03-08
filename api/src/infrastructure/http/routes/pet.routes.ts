import { Router } from 'express';
import multer from 'multer';
import { PetController } from '../controllers/PetController';
import { UserRole } from '../../../domain/entities/User';
import { uploadRateLimiter } from '../middlewares/rateLimiter.middleware';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB guard at transport level
});

export function createPetRouter(
  controller: PetController,
  authenticate: ReturnType<typeof import('../middlewares/auth.middleware')['createAuthMiddleware']>,
  requireRole: typeof import('../middlewares/auth.middleware')['requireRole'],
): Router {
  const router = Router();

  // Public
  router.get('/', controller.search);
  router.get('/:id', controller.getById);

  // Shelter staff + Admin
  router.post(
    '/',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF, UserRole.ADMIN),
    controller.create,
  );

  router.put(
    '/:id',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF, UserRole.ADMIN),
    controller.update,
  );

  router.delete(
    '/:id',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF, UserRole.ADMIN),
    controller.delete,
  );

  router.post(
    '/:id/photos',
    authenticate,
    requireRole(UserRole.SHELTER_STAFF, UserRole.ADMIN),
    uploadRateLimiter,
    upload.single('file'),
    controller.uploadPhoto,
  );

  return router;
}
