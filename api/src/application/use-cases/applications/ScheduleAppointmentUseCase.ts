import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { INotificationService } from '../../services/INotificationService';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { NotFoundError, ForbiddenError, ValidationError } from '../../errors/AppError';
import { ApplicationDto, toApplicationDto } from '../../dtos/ApplicationDto';
import { UserRole } from '../../../domain/entities/User';

export const ScheduleAppointmentInputSchema = z.object({
  scheduledAt: z.string().datetime({ message: 'Must be a valid ISO 8601 datetime' }),
  notes: z.string().max(500).optional(),
});

export type ScheduleAppointmentInput = z.infer<typeof ScheduleAppointmentInputSchema>;

export interface ScheduleAppointmentActor {
  id: string;
  role: UserRole;
}

export class ScheduleAppointmentUseCase {
  constructor(
    private readonly applicationRepository: IApplicationRepository,
    private readonly petRepository: IPetRepository,
    private readonly shelterRepository: IShelterRepository,
    private readonly userRepository: IUserRepository,
    private readonly notificationService: INotificationService,
  ) {}

  async execute(
    applicationId: string,
    input: ScheduleAppointmentInput,
    actor: ScheduleAppointmentActor,
  ): Promise<ApplicationDto> {
    const parsed = ScheduleAppointmentInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError('Invalid appointment data',
        parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      );
    }

    const application = await this.applicationRepository.findById(applicationId);
    if (!application) throw new NotFoundError('Application', applicationId);

    const pet = await this.petRepository.findById(application.petId);
    if (!pet) throw new NotFoundError('Pet', application.petId);

    if (actor.role !== UserRole.ADMIN) {
      const shelter = await this.shelterRepository.findByOwnerId(actor.id);
      if (!shelter || shelter.id !== pet.shelterId) {
        throw new ForbiddenError('You can only schedule appointments for your shelter\'s applications');
      }
    }

    const scheduledAt = new Date(parsed.data.scheduledAt);
    const updated = application.scheduleAppointment({
      id: uuidv4(),
      scheduledAt,
      notes: parsed.data.notes,
    });

    await this.applicationRepository.update(updated);

    // Notify adopter
    const adopter = await this.userRepository.findById(application.adopterId);
    if (adopter) {
      await Promise.all([
        this.notificationService.sendEmail({
          to: adopter.email.value,
          subject: `Meet & greet scheduled for ${pet.name}`,
          templateName: 'appointment-scheduled',
          templateData: {
            adopterName: adopter.name,
            petName: pet.name,
            scheduledAt: scheduledAt.toISOString(),
            notes: parsed.data.notes,
          },
        }),
        this.notificationService.sendInApp({
          userId: adopter.id,
          type: 'appointment.scheduled',
          title: `Meet & greet for ${pet.name}`,
          body: `Appointment scheduled for ${scheduledAt.toLocaleDateString()}.`,
        }),
      ]);
    }

    return toApplicationDto(updated);
  }
}
