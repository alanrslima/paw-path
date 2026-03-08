import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { User, UserRole } from '../../../domain/entities/User';
import { IPasswordService } from '../../services/IPasswordService';
import { ITokenService } from '../../services/ITokenService';
import { ConflictError, ValidationError } from '../../errors/AppError';
import { AuthResponseDto, toUserDto } from '../../dtos/UserDto';

export const RegisterInputSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().optional(),
  role: z.nativeEnum(UserRole).optional(),
});

export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export class RegisterUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordService: IPasswordService,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: RegisterInput): Promise<AuthResponseDto> {
    // Validate input
    const parsed = RegisterInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid registration input', 
        parsed.error.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }))
      );
    }

    // Check email uniqueness
    const emailExists = await this.userRepository.existsByEmail(input.email);
    if (emailExists) {
      throw new ConflictError(`Email "${input.email}" is already registered`);
    }

    // Hash password
    const passwordHash = await this.passwordService.hash(input.password);

    // Create and persist user
    const user = User.create({
      id: uuidv4(),
      email: input.email,
      passwordHash,
      name: input.name,
      phone: input.phone,
      role: input.role ?? UserRole.ADOPTER,
    });

    await this.userRepository.save(user);

    // Issue tokens
    const tokenPayload = { userId: user.id, email: user.email.value, role: user.role };
    const accessToken = this.tokenService.generateAccessToken(tokenPayload);
    const refreshToken = this.tokenService.generateRefreshToken(tokenPayload);
    await this.tokenService.storeRefreshToken(user.id, refreshToken);

    return {
      user: toUserDto(user),
      tokens: { accessToken, refreshToken, expiresIn: 900 }, // 15 min
    };
  }
}
