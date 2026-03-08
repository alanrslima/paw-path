import { z } from 'zod';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { UserRole } from '../../../domain/entities/User';
import { NotFoundError, ForbiddenError, ValidationError } from '../../errors/AppError';
import { UserDto, toUserDto } from '../../dtos/UserDto';

export const ChangeRoleInputSchema = z.object({
  role: z.nativeEnum(UserRole),
});

export type ChangeRoleInput = z.infer<typeof ChangeRoleInputSchema>;

export class ManageUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async changeRole(
    targetUserId: string,
    input: ChangeRoleInput,
    actorId: string,
  ): Promise<UserDto> {
    const parsed = ChangeRoleInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid role',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    if (targetUserId === actorId) {
      throw new ForbiddenError('You cannot change your own role');
    }

    const user = await this.userRepository.findById(targetUserId);
    if (!user) throw new NotFoundError('User', targetUserId);

    const updated = user.changeRole(parsed.data.role);
    await this.userRepository.update(updated);
    return toUserDto(updated);
  }

  async deactivate(targetUserId: string, actorId: string): Promise<UserDto> {
    if (targetUserId === actorId) {
      throw new ForbiddenError('You cannot deactivate your own account');
    }

    const user = await this.userRepository.findById(targetUserId);
    if (!user) throw new NotFoundError('User', targetUserId);

    const deactivated = user.deactivate();
    await this.userRepository.update(deactivated);
    return toUserDto(deactivated);
  }

  async listUsers(options?: { role?: UserRole; isActive?: boolean }): Promise<UserDto[]> {
    const users = await this.userRepository.findAll(options);
    return users.map(toUserDto);
  }
}
