import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { NotFoundError, ForbiddenError, BusinessRuleError } from '../../errors/AppError';
import { UserRole } from '../../../domain/entities/User';
import { ApplicationStatusValue } from '../../../domain/value-objects/ApplicationStatus';

export interface DeletePetActor {
  id: string;
  role: UserRole;
}

export class DeletePetUseCase {
  constructor(
    private readonly petRepository: IPetRepository,
    private readonly shelterRepository: IShelterRepository,
    private readonly applicationRepository: IApplicationRepository,
  ) {}

  async execute(petId: string, actor: DeletePetActor): Promise<void> {
    const pet = await this.petRepository.findById(petId);
    if (!pet) throw new NotFoundError('Pet', petId);

    if (actor.role !== UserRole.ADMIN) {
      const shelter = await this.shelterRepository.findByOwnerId(actor.id);
      if (!shelter || shelter.id !== pet.shelterId) {
        throw new ForbiddenError('You can only delete pets belonging to your shelter');
      }
    }

    // Guard: cannot delete if there are active (non-terminal) applications
    const activeApps = await this.applicationRepository.findAll(
      { petId, status: ApplicationStatusValue.PENDING },
      { page: 1, pageSize: 1 },
    );
    const reviewApps = await this.applicationRepository.findAll(
      { petId, status: ApplicationStatusValue.UNDER_REVIEW },
      { page: 1, pageSize: 1 },
    );

    if (activeApps.total > 0 || reviewApps.total > 0) {
      throw new BusinessRuleError(
        'Cannot delete a pet with pending or under-review applications. ' +
        'Reject or withdraw all applications first.',
      );
    }

    await this.petRepository.delete(petId);
  }
}
