import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { NotFoundError } from '../../errors/AppError';
import { PetDto, toPetDto } from '../../dtos/PetDto';

export class GetPetByIdUseCase {
  constructor(private readonly petRepository: IPetRepository) {}

  async execute(petId: string): Promise<PetDto> {
    const pet = await this.petRepository.findById(petId);
    if (!pet) throw new NotFoundError('Pet', petId);
    return toPetDto(pet);
  }
}
