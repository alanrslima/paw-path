import { Request, Response, NextFunction } from 'express';
import { ITokenService, TokenPayload } from '../../../application/services/ITokenService';
import { UnauthorizedError } from '../../../application/errors/AppError';
import { UserRole } from '../../../domain/entities/User';

// Augment Express Request with our user type
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function createAuthMiddleware(tokenService: ITokenService) {
  return function authenticate(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or malformed Authorization header'));
    }

    const token = authHeader.slice(7);

    try {
      req.user = tokenService.verifyAccessToken(token);
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired access token'));
    }
  };
}

export function requireRole(...roles: UserRole[]) {
  return function rbac(req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new (require('../../../application/errors/AppError').ForbiddenError)(
          `Access denied. Required role: ${roles.join(' or ')}`,
        ),
      );
    }

    next();
  };
}

/** Middleware that authenticates but does NOT reject unauthenticated requests */
export function createOptionalAuthMiddleware(tokenService: ITokenService) {
  return function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return next();

    const token = authHeader.slice(7);
    try {
      req.user = tokenService.verifyAccessToken(token);
    } catch {
      // Silently ignore invalid tokens for optional auth
    }
    next();
  };
}
