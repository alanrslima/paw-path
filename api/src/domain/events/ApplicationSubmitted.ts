import { DomainEvent } from './DomainEvent';
import { v4 as uuidv4 } from 'uuid';

export class ApplicationSubmitted implements DomainEvent {
  readonly eventId: string;
  readonly occurredAt: Date;
  readonly eventName = 'application.submitted';

  constructor(
    public readonly applicationId: string,
    public readonly petId: string,
    public readonly petName: string,
    public readonly adopterId: string,
    public readonly adopterName: string,
    public readonly adopterEmail: string,
    public readonly shelterId: string,
  ) {
    this.eventId = uuidv4();
    this.occurredAt = new Date();
  }
}
