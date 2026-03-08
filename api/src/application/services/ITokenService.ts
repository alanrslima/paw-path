import { UserRole } from '../../domain/entities/User';

export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface ITokenService {
  generateAccessToken(payload: TokenPayload): string;
  generateRefreshToken(payload: TokenPayload): string;
  verifyAccessToken(token: string): TokenPayload;
  verifyRefreshToken(token: string): TokenPayload;
  /** Store refresh token in a durable store (e.g. Redis) */
  storeRefreshToken(userId: string, token: string): Promise<void>;
  /** Returns the stored token, or null if missing/expired */
  getStoredRefreshToken(userId: string): Promise<string | null>;
  /** Revoke / delete the stored refresh token */
  revokeRefreshToken(userId: string): Promise<void>;
}
