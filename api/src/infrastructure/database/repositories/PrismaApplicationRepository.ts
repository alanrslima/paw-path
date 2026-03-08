import { PrismaClient, Prisma } from '@prisma/client';
import {
  IApplicationRepository,
  ApplicationFilters,
} from '../../../domain/repositories/IApplicationRepository';
import { PaginationOptions, PaginatedResult } from '../../../domain/repositories/IPetRepository';
import { Application } from '../../../domain/entities/Application';
import {
  prismaApplicationToDomain,
  domainApplicationToPrismaData,
} from '../mappers/ApplicationMapper';

export class PrismaApplicationRepository implements IApplicationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Application | null> {
    const record = await this.prisma.application.findUnique({
      where: { id },
      include: { appointments: { orderBy: { scheduledAt: 'asc' } } },
    });
    return record ? prismaApplicationToDomain(record) : null;
  }

  async findAll(
    filters: ApplicationFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Application>> {
    const where: Prisma.ApplicationWhereInput = {
      ...(filters.adopterId && { adopterId: filters.adopterId }),
      ...(filters.petId && { petId: filters.petId }),
      ...(filters.status && { status: filters.status }),
      // Shelter filter requires a join through Pet → Shelter
      ...(filters.shelterId && {
        pet: { shelterId: filters.shelterId },
      }),
    };

    const skip = (pagination.page - 1) * pagination.pageSize;

    const [records, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: { appointments: { orderBy: { scheduledAt: 'asc' } } },
        skip,
        take: pagination.pageSize,
        orderBy: { submittedAt: 'desc' },
      }),
      this.prisma.application.count({ where }),
    ]);

    return {
      items: records.map(prismaApplicationToDomain),
      total,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil(total / pagination.pageSize),
    };
  }

  async findByAdopterAndPet(adopterId: string, petId: string): Promise<Application | null> {
    const record = await this.prisma.application.findFirst({
      where: { adopterId, petId },
      include: { appointments: { orderBy: { scheduledAt: 'asc' } } },
      orderBy: { submittedAt: 'desc' },
    });
    return record ? prismaApplicationToDomain(record) : null;
  }

  async save(application: Application): Promise<void> {
    const data = domainApplicationToPrismaData(application);

    await this.prisma.application.create({
      data: {
        ...data,
        appointments: {
          create: application.appointments.map((a) => ({
            id: a.id,
            scheduledAt: a.scheduledAt,
            notes: a.notes ?? null,
          })),
        },
      },
    });
  }

  async update(application: Application): Promise<void> {
    const { id, submittedAt, ...rest } = domainApplicationToPrismaData(application);

    await this.prisma.$transaction([
      this.prisma.application.update({ where: { id }, data: rest }),
      // Sync appointments (append-only in the domain, but sync for safety)
      this.prisma.appointment.deleteMany({ where: { applicationId: id } }),
      ...(application.appointments.length > 0
        ? [
            this.prisma.appointment.createMany({
              data: application.appointments.map((a) => ({
                id: a.id,
                scheduledAt: a.scheduledAt,
                notes: a.notes ?? null,
                applicationId: id,
              })),
            }),
          ]
        : []),
    ]);
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.application.count({ where: { id } });
    return count > 0;
  }
}
