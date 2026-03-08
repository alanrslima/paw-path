import { z } from 'zod';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { ApplicationStatusValue } from '../../../domain/value-objects/ApplicationStatus';
import { ValidationError } from '../../errors/AppError';
import { ApplicationSummaryDto, toApplicationSummaryDto } from '../../dtos/ApplicationDto';
import { PaginatedResponseDto, toPaginatedResponseDto } from '../../dtos/PaginatedResponseDto';
import { UserRole } from '../../../domain/entities/User';

export const GetApplicationsInputSchema = z.object({
  status: z.nativeEnum(ApplicationStatusValue).optional(),
  petId: z.string().uuid().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export type GetApplicationsInput = z.infer<typeof GetApplicationsInputSchema>;

export interface GetApplicationsActor {
  id: string;
  role: UserRole;
}

export class GetApplicationsUseCase {
  constructor(
    private readonly applicationRepository: IApplicationRepository,
    private readonly shelterRepository: IShelterRepository,
  ) {}

  async execute(
    input: GetApplicationsInput,
    actor: GetApplicationsActor,
  ): Promise<PaginatedResponseDto<ApplicationSummaryDto>> {
    const parsed = GetApplicationsInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid query parameters',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const { page, pageSize, ...filterInput } = parsed.data;

    let scopedFilters: Parameters<typeof this.applicationRepository.findAll>[0] = {
      ...filterInput,
    };

    // Scope results based on role
    if (actor.role === UserRole.ADOPTER) {
      scopedFilters = { ...scopedFilters, adopterId: actor.id };
    } else if (actor.role === UserRole.SHELTER_STAFF) {
      const shelter = await this.shelterRepository.findByOwnerId(actor.id);
      scopedFilters = { ...scopedFilters, shelterId: shelter?.id };
    }
    // ADMIN sees all — no additional filter

    const result = await this.applicationRepository.findAll(scopedFilters, { page, pageSize });
    return toPaginatedResponseDto(result, toApplicationSummaryDto);
  }
}
