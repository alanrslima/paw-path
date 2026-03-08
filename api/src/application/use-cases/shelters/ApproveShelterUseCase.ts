import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { INotificationService } from '../../services/INotificationService';
import { ShelterApproved } from '../../../domain/events/ShelterApproved';
import { NotFoundError } from '../../errors/AppError';
import { ShelterDto, toShelterDto } from '../../dtos/ShelterDto';

export class ApproveShelterUseCase {
  constructor(
    private readonly shelterRepository: IShelterRepository,
    private readonly userRepository: IUserRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(shelterId: string): Promise<ShelterDto> {
    const shelter = await this.shelterRepository.findById(shelterId);
    if (!shelter) throw new NotFoundError('Shelter', shelterId);

    // Domain entity validates the transition (throws if already approved)
    const approved = shelter.approve();
    await this.shelterRepository.update(approved);

    // Notify owner
    const owner = await this.userRepository.findById(shelter.ownerId);
    if (owner) {
      const event = new ShelterApproved(shelter.id, shelter.name, owner.email.value, owner.name);

      await Promise.all([
        this.notificationService.sendEmail({
          to: owner.email.value,
          subject: `Your shelter "${shelter.name}" has been approved!`,
          templateName: 'shelter-approved',
          templateData: {
            ownerName: owner.name,
            shelterName: shelter.name,
          },
        }),
        this.notificationService.sendInApp({
          userId: owner.id,
          type: event.eventName,
          title: 'Shelter approved!',
          body: `Congratulations! "${shelter.name}" is now approved and can list pets.`,
        }),
      ]);
    }

    return toShelterDto(approved);
  }
}
