import { PrismaClient, Prisma } from '@prisma/client';
import { IPetRepository, PetSearchFilters } from '../../../domain/repositories/IPetRepository';
import { PaginationOptions, PaginatedResult } from '../../../domain/repositories/IPetRepository';
import { Pet } from '../../../domain/entities/Pet';
import { prismaPetToDomain, domainPetToPrismaData } from '../mappers/PetMapper';

const petWithPhotos = Prisma.validator<Prisma.PetDefaultArgs>()({
  include: { photos: true },
});
type PetWithPhotos = Prisma.PetGetPayload<typeof petWithPhotos>;

export class PrismaPetRepository implements IPetRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Pet | null> {
    const record = await this.prisma.pet.findUnique({
      where: { id },
      include: { photos: true },
    });
    return record ? prismaPetToDomain(record) : null;
  }

  async findAll(
    filters: PetSearchFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Pet>> {
    const where: Prisma.PetWhereInput = {
      ...(filters.species && { species: filters.species }),
      ...(filters.gender && { gender: filters.gender }),
      ...(filters.size && { size: filters.size }),
      ...(filters.status && { status: filters.status }),
      ...(filters.shelterId && { shelterId: filters.shelterId }),
      ...(filters.breed && {
        breed: { contains: filters.breed, mode: 'insensitive' },
      }),
      ...(filters.city && {
        shelter: { city: { contains: filters.city, mode: 'insensitive' } },
      }),
      ...((filters.minAgeMonths !== undefined || filters.maxAgeMonths !== undefined) && {
        ageInMonths: {
          ...(filters.minAgeMonths !== undefined && { gte: filters.minAgeMonths }),
          ...(filters.maxAgeMonths !== undefined && { lte: filters.maxAgeMonths }),
        },
      }),
    };

    const skip = (pagination.page - 1) * pagination.pageSize;

    const [records, total] = await Promise.all([
      this.prisma.pet.findMany({
        where,
        include: { photos: true },
        skip,
        take: pagination.pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.pet.count({ where }),
    ]);

    return {
      items: records.map(prismaPetToDomain),
      total,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil(total / pagination.pageSize),
    };
  }

  async findByShelterId(shelterId: string): Promise<Pet[]> {
    const records = await this.prisma.pet.findMany({
      where: { shelterId },
      include: { photos: true },
      orderBy: { createdAt: 'desc' },
    });
    return records.map(prismaPetToDomain);
  }

  async save(pet: Pet): Promise<void> {
    const petData = domainPetToPrismaData(pet);
    const { id, ...rest } = petData;

    await this.prisma.pet.create({
      data: {
        ...rest,
        id,
        photos: {
          create: pet.photos.map((p) => ({
            id: p.id,
            url: p.url,
            isPrimary: p.isPrimary,
          })),
        },
      },
    });
  }

  async update(pet: Pet): Promise<void> {
    const petData = domainPetToPrismaData(pet);
    const { id, createdAt, ...rest } = petData;

    await this.prisma.$transaction([
      // Update scalar fields
      this.prisma.pet.update({ where: { id }, data: rest }),
      // Sync photos: delete all then re-insert (photos are low-cardinality)
      this.prisma.petPhoto.deleteMany({ where: { petId: id } }),
      ...(pet.photos.length > 0
        ? [
            this.prisma.petPhoto.createMany({
              data: pet.photos.map((p) => ({
                id: p.id,
                url: p.url,
                isPrimary: p.isPrimary,
                petId: id,
              })),
            }),
          ]
        : []),
    ]);
  }

  async delete(id: string): Promise<void> {
    // photos, healthRecords and appointments cascade via FK onDelete: Cascade
    await this.prisma.pet.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.pet.count({ where: { id } });
    return count > 0;
  }
}
