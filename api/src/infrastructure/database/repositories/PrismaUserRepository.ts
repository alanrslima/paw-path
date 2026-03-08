import { PrismaClient } from '@prisma/client';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { User, UserRole } from '../../../domain/entities/User';
import { prismaUserToDomain, domainUserToPrisma } from '../mappers/UserMapper';

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });
    return record ? prismaUserToDomain(record) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    return record ? prismaUserToDomain(record) : null;
  }

  async findAll(options?: { role?: UserRole; isActive?: boolean }): Promise<User[]> {
    const records = await this.prisma.user.findMany({
      where: {
        ...(options?.role !== undefined && { role: options.role }),
        ...(options?.isActive !== undefined && { isActive: options.isActive }),
      },
      orderBy: { createdAt: 'desc' },
    });
    return records.map(prismaUserToDomain);
  }

  async save(user: User): Promise<void> {
    const data = domainUserToPrisma(user);
    await this.prisma.user.create({ data });
  }

  async update(user: User): Promise<void> {
    const { id, createdAt, ...data } = domainUserToPrisma(user);
    await this.prisma.user.update({ where: { id }, data });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.user.count({ where: { id } });
    return count > 0;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { email: email.toLowerCase() },
    });
    return count > 0;
  }
}
