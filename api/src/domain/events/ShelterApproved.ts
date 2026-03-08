import { DomainEvent } from './DomainEvent';
import { v4 as uuidv4 } from 'uuid';

export class ShelterApproved implements DomainEvent {
  readonly eventId: string;
  readonly occurredAt: Date;
  readonly eventName = 'shelter.approved';

  constructor(
    public readonly shelterId: string,
    public readonly shelterName: string,
    public readonly ownerEmail: string,
    public readonly ownerName: string,
  ) {
    this.eventId = uuidv4();
    this.occurredAt = new Date();
  }
}
