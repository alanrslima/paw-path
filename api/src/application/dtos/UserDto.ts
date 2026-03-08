import { User, UserRole } from '../../domain/entities/User';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds
}

export interface AuthResponseDto {
  user: UserDto;
  tokens: AuthTokensDto;
}

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email.value,
    name: user.name,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
