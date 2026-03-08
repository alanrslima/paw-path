import { Application, QuestionnaireAnswers, Appointment } from '../../domain/entities/Application';
import { ApplicationStatusValue } from '../../domain/value-objects/ApplicationStatus';

export interface AppointmentDto {
  id: string;
  scheduledAt: string;
  notes?: string;
}

export interface ApplicationDto {
  id: string;
  petId: string;
  adopterId: string;
  status: ApplicationStatusValue;
  answers: QuestionnaireAnswers;
  notes?: string;
  appointments: AppointmentDto[];
  submittedAt: string;
  updatedAt: string;
}

export interface ApplicationSummaryDto {
  id: string;
  petId: string;
  adopterId: string;
  status: ApplicationStatusValue;
  submittedAt: string;
  updatedAt: string;
}

export function toApplicationDto(application: Application): ApplicationDto {
  return {
    id: application.id,
    petId: application.petId,
    adopterId: application.adopterId,
    status: application.status.value,
    answers: application.answers,
    notes: application.notes,
    appointments: application.appointments.map((a) => ({
      id: a.id,
      scheduledAt: a.scheduledAt.toISOString(),
      notes: a.notes,
    })),
    submittedAt: application.submittedAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

export function toApplicationSummaryDto(application: Application): ApplicationSummaryDto {
  return {
    id: application.id,
    petId: application.petId,
    adopterId: application.adopterId,
    status: application.status.value,
    submittedAt: application.submittedAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}
