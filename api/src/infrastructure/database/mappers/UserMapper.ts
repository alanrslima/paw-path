import { User as PrismaUser } from '@prisma/client';
import { User, UserRole } from '../../../domain/entities/User';
import { Email } from '../../../domain/value-objects/Email';

export function prismaUserToDomain(record: PrismaUser): User {
  return User.reconstitute({
    id: record.id,
    email: Email.create(record.email),
    passwordHash: record.passwordHash,
    name: record.name,
    phone: record.phone ?? undefined,
    role: record.role as UserRole,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}

export function domainUserToPrisma(user: User): Omit<PrismaUser, 'createdAt' | 'updatedAt'> & {
  createdAt: Date;
  updatedAt: Date;
} {
  return {
    id: user.id,
    email: user.email.value,
    passwordHash: user.passwordHash,
    name: user.name,
    phone: user.phone ?? null,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
