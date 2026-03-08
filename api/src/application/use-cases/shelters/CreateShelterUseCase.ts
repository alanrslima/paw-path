import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { Shelter } from '../../../domain/entities/Shelter';
import { ConflictError, ValidationError } from '../../errors/AppError';
import { ShelterDto, toShelterDto } from '../../dtos/ShelterDto';

export const CreateShelterInputSchema = z.object({
  name: z.string().min(2).max(150),
  description: z.string().max(1000).optional(),
  address: z.object({
    street: z.string().min(1).max(200),
    city: z.string().min(1).max(100),
    state: z.string().min(2).max(50),
    zipCode: z.string().min(3).max(20),
  }),
  phone: z.string().min(7).max(30),
  email: z.string().email(),
  website: z.string().url().optional(),
});

export type CreateShelterInput = z.infer<typeof CreateShelterInputSchema>;

export class CreateShelterUseCase {
  constructor(private readonly shelterRepository: IShelterRepository) {}

  async execute(input: CreateShelterInput, ownerId: string): Promise<ShelterDto> {
    const parsed = CreateShelterInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid shelter data',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    // One shelter per staff user
    const existingShelter = await this.shelterRepository.existsByOwnerId(ownerId);
    if (existingShelter) {
      throw new ConflictError('This user already owns a shelter');
    }

    const shelter = Shelter.create({ id: uuidv4(), ...parsed.data, ownerId });
    await this.shelterRepository.save(shelter);
    return toShelterDto(shelter);
  }
}
