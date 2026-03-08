import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { INotificationService } from '../../services/INotificationService';
import { Application } from '../../../domain/entities/Application';
import { ApplicationSubmitted } from '../../../domain/events/ApplicationSubmitted';
import {
  NotFoundError,
  ConflictError,
  BusinessRuleError,
  ValidationError,
} from '../../errors/AppError';
import { ApplicationDto, toApplicationDto } from '../../dtos/ApplicationDto';

export const SubmitApplicationInputSchema = z.object({
  petId: z.string().uuid(),
  answers: z.object({
    hasOwnedPetsBefore: z.boolean(),
    currentPets: z.string().max(500).optional(),
    housingType: z.enum(['house', 'apartment', 'other']),
    hasYard: z.boolean().optional(),
    hoursAlonePerDay: z.number().int().min(0).max(24),
    hasChildren: z.boolean().optional(),
    childrenAges: z.string().max(200).optional(),
    reasonForAdoption: z.string().min(20, 'Please provide at least 20 characters').max(2000),
    agreedToHomeVisit: z.boolean().refine((v) => v === true, {
      message: 'You must agree to a potential home visit',
    }),
  }),
});

export type SubmitApplicationInput = z.infer<typeof SubmitApplicationInputSchema>;

export class SubmitApplicationUseCase {
  constructor(
    private readonly applicationRepository: IApplicationRepository,
    private readonly petRepository: IPetRepository,
    private readonly userRepository: IUserRepository,
    private readonly shelterRepository: IShelterRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(input: SubmitApplicationInput, adopterId: string): Promise<ApplicationDto> {
    const parsed = SubmitApplicationInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid application data',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const { petId, answers } = parsed.data;

    // Verify pet exists and is available
    const pet = await this.petRepository.findById(petId);
    if (!pet) throw new NotFoundError('Pet', petId);
    if (!pet.isAvailable()) {
      throw new BusinessRuleError(`Pet "${pet.name}" is not available for adoption`);
    }

    // Verify adopter exists
    const adopter = await this.userRepository.findById(adopterId);
    if (!adopter) throw new NotFoundError('User', adopterId);

    // No duplicate applications
    const existing = await this.applicationRepository.findByAdopterAndPet(adopterId, petId);
    if (existing && !existing.status.isTerminal()) {
      throw new ConflictError('You already have an active application for this pet');
    }

    const application = Application.create({ id: uuidv4(), petId, adopterId, answers });
    await this.applicationRepository.save(application);

    // Emit event and notify shelter
    const event = new ApplicationSubmitted(
      application.id,
      pet.id,
      pet.name,
      adopter.id,
      adopter.name,
      adopter.email.value,
      pet.shelterId,
    );

    const shelter = await this.shelterRepository.findById(pet.shelterId);
    if (shelter) {
      const shelterOwner = await this.userRepository.findById(shelter.ownerId);
      if (shelterOwner) {
        await Promise.all([
          this.notificationService.sendEmail({
            to: shelterOwner.email.value,
            subject: `New adoption application for ${pet.name}`,
            templateName: 'application-submitted-shelter',
            templateData: {
              shelterName: shelter.name,
              petName: pet.name,
              adopterName: adopter.name,
              applicationId: application.id,
            },
          }),
          this.notificationService.sendInApp({
            userId: shelterOwner.id,
            type: event.eventName,
            title: `New application for ${pet.name}`,
            body: `${adopter.name} applied to adopt ${pet.name}.`,
          }),
        ]);
      }
    }

    return toApplicationDto(application);
  }
}
