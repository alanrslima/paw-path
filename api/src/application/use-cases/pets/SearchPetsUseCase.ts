import { z } from 'zod';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { Species, Gender, Size } from '../../../domain/entities/Pet';
import { PetStatusValue } from '../../../domain/value-objects/PetStatus';
import { ValidationError } from '../../errors/AppError';
import { PetSummaryDto, toPetSummaryDto } from '../../dtos/PetDto';
import { PaginatedResponseDto, toPaginatedResponseDto } from '../../dtos/PaginatedResponseDto';

export const SearchPetsInputSchema = z.object({
  species: z.nativeEnum(Species).optional(),
  breed: z.string().optional(),
  minAgeMonths: z.number().int().min(0).optional(),
  maxAgeMonths: z.number().int().min(0).optional(),
  gender: z.nativeEnum(Gender).optional(),
  size: z.nativeEnum(Size).optional(),
  city: z.string().optional(),
  status: z.nativeEnum(PetStatusValue).optional(),
  shelterId: z.string().uuid().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
}).refine(
  (d) => d.minAgeMonths === undefined || d.maxAgeMonths === undefined || d.minAgeMonths <= d.maxAgeMonths,
  { message: 'minAgeMonths must be <= maxAgeMonths', path: ['minAgeMonths'] },
);

export type SearchPetsInput = z.infer<typeof SearchPetsInputSchema>;

export class SearchPetsUseCase {
  constructor(private readonly petRepository: IPetRepository) {}

  async execute(input: SearchPetsInput): Promise<PaginatedResponseDto<PetSummaryDto>> {
    const parsed = SearchPetsInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid search parameters',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const { page, pageSize, ...filters } = parsed.data;

    // Public search defaults to available pets only
    const effectiveFilters = {
      ...filters,
      status: filters.status ?? PetStatusValue.AVAILABLE,
    };

    const result = await this.petRepository.findAll(effectiveFilters, { page, pageSize });
    return toPaginatedResponseDto(result, toPetSummaryDto);
  }
}
