import {
  Application as PrismaApplication,
  Appointment as PrismaAppointment,
} from '@prisma/client';
import { Application, QuestionnaireAnswers, Appointment } from '../../../domain/entities/Application';
import { ApplicationStatus, ApplicationStatusValue } from '../../../domain/value-objects/ApplicationStatus';

type PrismaApplicationWithAppointments = PrismaApplication & {
  appointments: PrismaAppointment[];
};

export function prismaApplicationToDomain(record: PrismaApplicationWithAppointments): Application {
  const appointments: Appointment[] = record.appointments.map((a) => ({
    id: a.id,
    scheduledAt: a.scheduledAt,
    notes: a.notes ?? undefined,
  }));

  return Application.reconstitute({
    id: record.id,
    petId: record.petId,
    adopterId: record.adopterId,
    status: ApplicationStatus.create(record.status as ApplicationStatusValue),
    answers: record.answers as QuestionnaireAnswers,
    notes: record.notes ?? undefined,
    appointments,
    submittedAt: record.submittedAt,
    updatedAt: record.updatedAt,
  });
}

export function domainApplicationToPrismaData(
  application: Application,
): Omit<PrismaApplication, 'submittedAt' | 'updatedAt'> & { submittedAt: Date; updatedAt: Date } {
  return {
    id: application.id,
    petId: application.petId,
    adopterId: application.adopterId,
    status: application.status.value,
    answers: application.answers as Record<string, unknown>,
    notes: application.notes ?? null,
    submittedAt: application.submittedAt,
    updatedAt: application.updatedAt,
  };
}
