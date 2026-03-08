import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import { ITokenService, TokenPayload } from '../../application/services/ITokenService';
import { UserRole } from '../../domain/entities/User';
import { RedisCache } from '../cache/RedisCache';

const REFRESH_TOKEN_KEY_PREFIX = 'refresh_token:';
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export class JwtTokenService implements ITokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;

  constructor(private readonly cache: RedisCache) {
    this.accessSecret = process.env.JWT_SECRET ?? 'change-me-in-production';
    this.refreshSecret = process.env.JWT_REFRESH_SECRET ?? 'change-me-refresh-in-production';

    if (process.env.NODE_ENV === 'production') {
      if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
        throw new Error('JWT secrets must be set in production via environment variables');
      }
    }
  }

  generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.accessSecret, { expiresIn: '15m' });
  }

  generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.refreshSecret, { expiresIn: '7d' });
  }

  verifyAccessToken(token: string): TokenPayload {
    const decoded = jwt.verify(token, this.accessSecret) as JwtPayload & TokenPayload;
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role as UserRole,
    };
  }

  verifyRefreshToken(token: string): TokenPayload {
    const decoded = jwt.verify(token, this.refreshSecret) as JwtPayload & TokenPayload;
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role as UserRole,
    };
  }

  async storeRefreshToken(userId: string, token: string): Promise<void> {
    await this.cache.set(
      `${REFRESH_TOKEN_KEY_PREFIX}${userId}`,
      token,
      REFRESH_TOKEN_TTL_SECONDS,
    );
  }

  async getStoredRefreshToken(userId: string): Promise<string | null> {
    return this.cache.get(`${REFRESH_TOKEN_KEY_PREFIX}${userId}`);
  }

  async revokeRefreshToken(userId: string): Promise<void> {
    await this.cache.del(`${REFRESH_TOKEN_KEY_PREFIX}${userId}`);
  }
}
