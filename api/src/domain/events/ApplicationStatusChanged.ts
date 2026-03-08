import { DomainEvent } from './DomainEvent';
import { ApplicationStatusValue } from '../value-objects/ApplicationStatus';
import { v4 as uuidv4 } from 'uuid';

export class ApplicationStatusChanged implements DomainEvent {
  readonly eventId: string;
  readonly occurredAt: Date;
  readonly eventName = 'application.status_changed';

  constructor(
    public readonly applicationId: string,
    public readonly petId: string,
    public readonly petName: string,
    public readonly adopterId: string,
    public readonly adopterEmail: string,
    public readonly previousStatus: ApplicationStatusValue,
    public readonly newStatus: ApplicationStatusValue,
    public readonly notes?: string,
  ) {
    this.eventId = uuidv4();
    this.occurredAt = new Date();
  }
}
