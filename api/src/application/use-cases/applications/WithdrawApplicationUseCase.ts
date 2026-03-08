import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { INotificationService } from '../../services/INotificationService';
import { ApplicationStatusValue } from '../../../domain/value-objects/ApplicationStatus';
import { PetStatusValue } from '../../../domain/value-objects/PetStatus';
import { NotFoundError, ForbiddenError } from '../../errors/AppError';
import { ApplicationDto, toApplicationDto } from '../../dtos/ApplicationDto';

export class WithdrawApplicationUseCase {
  constructor(
    private readonly applicationRepository: IApplicationRepository,
    private readonly petRepository: IPetRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(applicationId: string, adopterId: string): Promise<ApplicationDto> {
    const application = await this.applicationRepository.findById(applicationId);
    if (!application) throw new NotFoundError('Application', applicationId);

    if (application.adopterId !== adopterId) {
      throw new ForbiddenError('You can only withdraw your own applications');
    }

    // Domain entity validates that it's not already terminal
    const withdrawn = application.withdraw(adopterId);
    await this.applicationRepository.update(withdrawn);

    // If the application was approved and the pet was on hold, release it
    const pet = await this.petRepository.findById(application.petId);
    if (
      pet &&
      pet.status.isOnHold() &&
      application.status.value === ApplicationStatusValue.APPROVED
    ) {
      await this.petRepository.update(pet.makeAvailable());
    }

    return toApplicationDto(withdrawn);
  }
}
