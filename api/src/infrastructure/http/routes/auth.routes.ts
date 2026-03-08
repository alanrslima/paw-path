import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { loginRateLimiter, registerRateLimiter, authRateLimiter } from '../middlewares/rateLimiter.middleware';

export function createAuthRouter(
  controller: AuthController,
  authenticate: ReturnType<typeof import('../middlewares/auth.middleware')['createAuthMiddleware']>,
): Router {
  const router = Router();

  router.post('/register', registerRateLimiter, controller.register);
  router.post('/login', loginRateLimiter, controller.login);
  router.post('/refresh', authRateLimiter, controller.refresh);
  router.post('/logout', authenticate, controller.logout);
  router.get('/me', authenticate, controller.me);

  return router;
}
