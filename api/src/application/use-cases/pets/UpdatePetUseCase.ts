import { z } from 'zod';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { Species, Gender, Size } from '../../../domain/entities/Pet';
import { NotFoundError, ForbiddenError, ValidationError } from '../../errors/AppError';
import { PetDto, toPetDto } from '../../dtos/PetDto';
import { UserRole } from '../../../domain/entities/User';

export const UpdatePetInputSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  breed: z.string().max(100).optional(),
  ageInMonths: z.number().int().min(0).max(360).optional(),
  size: z.nativeEnum(Size).optional(),
  color: z.string().max(50).optional(),
  description: z.string().min(10).max(2000).optional(),
  temperament: z.array(z.string().max(50)).max(10).optional(),
  isSterilized: z.boolean().optional(),
  isVaccinated: z.boolean().optional(),
  isMicrochipped: z.boolean().optional(),
});

export type UpdatePetInput = z.infer<typeof UpdatePetInputSchema>;

export interface UpdatePetActor {
  id: string;
  role: UserRole;
}

export class UpdatePetUseCase {
  constructor(
    private readonly petRepository: IPetRepository,
    private readonly shelterRepository: IShelterRepository,
  ) {}

  async execute(petId: string, input: UpdatePetInput, actor: UpdatePetActor): Promise<PetDto> {
    const parsed = UpdatePetInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid update data',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const pet = await this.petRepository.findById(petId);
    if (!pet) throw new NotFoundError('Pet', petId);

    // Admins can update any pet; shelter staff can only update their own shelter's pets
    if (actor.role !== UserRole.ADMIN) {
      const shelter = await this.shelterRepository.findByOwnerId(actor.id);
      if (!shelter || shelter.id !== pet.shelterId) {
        throw new ForbiddenError('You can only update pets belonging to your shelter');
      }
    }

    const updated = pet.update(parsed.data);
    await this.petRepository.update(updated);
    return toPetDto(updated);
  }
}
