import { z } from 'zod';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IPasswordService } from '../../services/IPasswordService';
import { ITokenService } from '../../services/ITokenService';
import { UnauthorizedError, ValidationError } from '../../errors/AppError';
import { AuthResponseDto, toUserDto } from '../../dtos/UserDto';

export const LoginInputSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof LoginInputSchema>;

export class LoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordService: IPasswordService,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LoginInput): Promise<AuthResponseDto> {
    const parsed = LoginInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid login input',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    // Deliberately vague error to avoid user enumeration
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('This account has been deactivated');
    }

    const passwordMatch = await this.passwordService.compare(input.password, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokenPayload = { userId: user.id, email: user.email.value, role: user.role };
    const accessToken = this.tokenService.generateAccessToken(tokenPayload);
    const refreshToken = this.tokenService.generateRefreshToken(tokenPayload);
    await this.tokenService.storeRefreshToken(user.id, refreshToken);

    return {
      user: toUserDto(user),
      tokens: { accessToken, refreshToken, expiresIn: 900 },
    };
  }
}
