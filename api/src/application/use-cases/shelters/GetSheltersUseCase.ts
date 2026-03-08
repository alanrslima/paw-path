import { z } from 'zod';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { ValidationError } from '../../errors/AppError';
import { ShelterSummaryDto, toShelterSummaryDto } from '../../dtos/ShelterDto';
import { PaginatedResponseDto, toPaginatedResponseDto } from '../../dtos/PaginatedResponseDto';

export const GetSheltersInputSchema = z.object({
  isApproved: z.boolean().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export type GetSheltersInput = z.infer<typeof GetSheltersInputSchema>;

export class GetSheltersUseCase {
  constructor(private readonly shelterRepository: IShelterRepository) {}

  async execute(input: GetSheltersInput): Promise<PaginatedResponseDto<ShelterSummaryDto>> {
    const parsed = GetSheltersInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid query parameters',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const { page, pageSize, ...filters } = parsed.data;
    // Public listing shows only approved shelters by default
    const effectiveFilters = { ...filters, isApproved: filters.isApproved ?? true };
    const result = await this.shelterRepository.findAll(effectiveFilters, { page, pageSize });
    return toPaginatedResponseDto(result, toShelterSummaryDto);
  }
}
