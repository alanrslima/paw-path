import { z } from 'zod';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { INotificationService } from '../../services/INotificationService';
import { ApplicationStatusValue } from '../../../domain/value-objects/ApplicationStatus';
import { ApplicationStatusChanged } from '../../../domain/events/ApplicationStatusChanged';
import {
  NotFoundError,
  ForbiddenError,
  BusinessRuleError,
  ValidationError,
} from '../../errors/AppError';
import { ApplicationDto, toApplicationDto } from '../../dtos/ApplicationDto';
import { UserRole } from '../../../domain/entities/User';

export const ReviewApplicationInputSchema = z.object({
  status: z.enum([
    ApplicationStatusValue.UNDER_REVIEW,
    ApplicationStatusValue.APPROVED,
    ApplicationStatusValue.REJECTED,
  ]),
  notes: z.string().max(1000).optional(),
});

export type ReviewApplicationInput = z.infer<typeof ReviewApplicationInputSchema>;

export interface ReviewApplicationActor {
  id: string;
  role: UserRole;
}

export class ReviewApplicationUseCase {
  constructor(
    private readonly applicationRepository: IApplicationRepository,
    private readonly petRepository: IPetRepository,
    private readonly userRepository: IUserRepository,
    private readonly shelterRepository: IShelterRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(
    applicationId: string,
    input: ReviewApplicationInput,
    actor: ReviewApplicationActor,
  ): Promise<ApplicationDto> {
    const parsed = ReviewApplicationInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid review input',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const application = await this.applicationRepository.findById(applicationId);
    if (!application) throw new NotFoundError('Application', applicationId);

    const pet = await this.petRepository.findById(application.petId);
    if (!pet) throw new NotFoundError('Pet', application.petId);

    // Only the shelter that owns the pet (or admin) can review
    if (actor.role !== UserRole.ADMIN) {
      const shelter = await this.shelterRepository.findByOwnerId(actor.id);
      if (!shelter || shelter.id !== pet.shelterId) {
        throw new ForbiddenError('You can only review applications for your shelter\'s pets');
      }
    }

    if (application.status.isTerminal()) {
      throw new BusinessRuleError(
        `Application is already in terminal state "${application.status.value}"`,
      );
    }

    const previousStatus = application.status.value;

    // Apply the appropriate domain method
    let updated = application;
    switch (parsed.data.status) {
      case ApplicationStatusValue.UNDER_REVIEW:
        updated = application.startReview();
        break;
      case ApplicationStatusValue.APPROVED:
        updated = application.approve(parsed.data.notes);
        // Put pet on hold when approved
        if (pet.isAvailable()) {
          await this.petRepository.update(pet.putOnHold());
        }
        break;
      case ApplicationStatusValue.REJECTED:
        updated = application.reject(parsed.data.notes);
        break;
    }

    await this.applicationRepository.update(updated);

    // Notify the adopter
    const adopter = await this.userRepository.findById(application.adopterId);
    if (adopter) {
      const event = new ApplicationStatusChanged(
        application.id,
        pet.id,
        pet.name,
        adopter.id,
        adopter.email.value,
        previousStatus,
        parsed.data.status,
        parsed.data.notes,
      );

      const statusLabel =
        parsed.data.status === ApplicationStatusValue.APPROVED ? 'approved' :
        parsed.data.status === ApplicationStatusValue.REJECTED ? 'rejected' :
        'under review';

      await Promise.all([
        this.notificationService.sendEmail({
          to: adopter.email.value,
          subject: `Your application for ${pet.name} is now ${statusLabel}`,
          templateName: 'application-status-changed',
          templateData: {
            adopterName: adopter.name,
            petName: pet.name,
            newStatus: statusLabel,
            notes: parsed.data.notes,
          },
        }),
        this.notificationService.sendInApp({
          userId: adopter.id,
          type: event.eventName,
          title: `Application update for ${pet.name}`,
          body: `Your application is now ${statusLabel}.`,
        }),
      ]);
    }

    return toApplicationDto(updated);
  }
}
