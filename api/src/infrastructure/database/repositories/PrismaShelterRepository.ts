import { PrismaClient } from '@prisma/client';
import { IShelterRepository, ShelterFilters } from '../../../domain/repositories/IShelterRepository';
import { PaginationOptions, PaginatedResult } from '../../../domain/repositories/IPetRepository';
import { Shelter } from '../../../domain/entities/Shelter';
import { prismaShelterToDomain, domainShelterToPrisma } from '../mappers/ShelterMapper';

export class PrismaShelterRepository implements IShelterRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Shelter | null> {
    const record = await this.prisma.shelter.findUnique({ where: { id } });
    return record ? prismaShelterToDomain(record) : null;
  }

  async findByOwnerId(ownerId: string): Promise<Shelter | null> {
    const record = await this.prisma.shelter.findUnique({ where: { ownerId } });
    return record ? prismaShelterToDomain(record) : null;
  }

  async findAll(
    filters: ShelterFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Shelter>> {
    const where = {
      ...(filters.isApproved !== undefined && { isApproved: filters.isApproved }),
      ...(filters.city && { city: { contains: filters.city, mode: 'insensitive' as const } }),
      ...(filters.state && { state: { equals: filters.state, mode: 'insensitive' as const } }),
    };

    const skip = (pagination.page - 1) * pagination.pageSize;

    const [records, total] = await Promise.all([
      this.prisma.shelter.findMany({
        where,
        skip,
        take: pagination.pageSize,
        orderBy: { name: 'asc' },
      }),
      this.prisma.shelter.count({ where }),
    ]);

    return {
      items: records.map(prismaShelterToDomain),
      total,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil(total / pagination.pageSize),
    };
  }

  async save(shelter: Shelter): Promise<void> {
    const data = domainShelterToPrisma(shelter);
    await this.prisma.shelter.create({ data });
  }

  async update(shelter: Shelter): Promise<void> {
    const { id, createdAt, ...data } = domainShelterToPrisma(shelter);
    await this.prisma.shelter.update({ where: { id }, data });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.shelter.count({ where: { id } });
    return count > 0;
  }

  async existsByOwnerId(ownerId: string): Promise<boolean> {
    const count = await this.prisma.shelter.count({ where: { ownerId } });
    return count > 0;
  }
}
