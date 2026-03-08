import { z } from 'zod';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { ITokenService } from '../../services/ITokenService';
import { UnauthorizedError, NotFoundError, ValidationError } from '../../errors/AppError';
import { AuthTokensDto } from '../../dtos/UserDto';

export const RefreshTokenInputSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RefreshTokenInput = z.infer<typeof RefreshTokenInputSchema>;

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: RefreshTokenInput): Promise<AuthTokensDto> {
    const parsed = RefreshTokenInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid input',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    // Verify signature
    let payload;
    try {
      payload = this.tokenService.verifyRefreshToken(input.refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Validate against stored token (rotation / replay protection)
    const storedToken = await this.tokenService.getStoredRefreshToken(payload.userId);
    if (!storedToken || storedToken !== input.refreshToken) {
      throw new UnauthorizedError('Refresh token has been revoked or already used');
    }

    // Ensure user is still active
    const user = await this.userRepository.findById(payload.userId);
    if (!user) throw new NotFoundError('User', payload.userId);
    if (!user.isActive) throw new UnauthorizedError('Account has been deactivated');

    // Rotate tokens
    const tokenPayload = { userId: user.id, email: user.email.value, role: user.role };
    const accessToken = this.tokenService.generateAccessToken(tokenPayload);
    const refreshToken = this.tokenService.generateRefreshToken(tokenPayload);
    await this.tokenService.storeRefreshToken(user.id, refreshToken);

    return { accessToken, refreshToken, expiresIn: 900 };
  }
}
