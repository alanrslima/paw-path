import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { Pet, Species, Gender, Size } from '../../../domain/entities/Pet';
import { NotFoundError, ForbiddenError, ValidationError } from '../../errors/AppError';
import { PetDto, toPetDto } from '../../dtos/PetDto';

export const CreatePetInputSchema = z.object({
  name: z.string().min(1).max(100),
  species: z.nativeEnum(Species),
  breed: z.string().max(100).optional(),
  ageInMonths: z.number().int().min(0).max(360),
  gender: z.nativeEnum(Gender),
  size: z.nativeEnum(Size),
  color: z.string().max(50).optional(),
  description: z.string().min(10).max(2000),
  temperament: z.array(z.string().max(50)).max(10).optional(),
  isSterilized: z.boolean().optional(),
  isVaccinated: z.boolean().optional(),
  isMicrochipped: z.boolean().optional(),
});

export type CreatePetInput = z.infer<typeof CreatePetInputSchema>;

export class CreatePetUseCase {
  constructor(
    private readonly petRepository: IPetRepository,
    private readonly shelterRepository: IShelterRepository,
  ) {}

  async execute(input: CreatePetInput, actorId: string): Promise<PetDto> {
    const parsed = CreatePetInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid pet data',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    // Resolve the shelter the actor owns
    const shelter = await this.shelterRepository.findByOwnerId(actorId);
    if (!shelter) throw new NotFoundError('Shelter for this user');
    if (!shelter.isApproved) {
      throw new ForbiddenError('Shelter must be approved before listing pets');
    }

    const pet = Pet.create({ id: uuidv4(), ...parsed.data, shelterId: shelter.id });
    await this.petRepository.save(pet);
    return toPetDto(pet);
  }
}
