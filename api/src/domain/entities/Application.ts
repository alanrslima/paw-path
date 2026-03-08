import { ApplicationStatus, ApplicationStatusValue } from '../value-objects/ApplicationStatus';

export interface QuestionnaireAnswers {
  hasOwnedPetsBefore: boolean;
  currentPets?: string;
  housingType: 'house' | 'apartment' | 'other';
  hasYard?: boolean;
  hoursAlonePerDay: number;
  hasChildren?: boolean;
  childrenAges?: string;
  reasonForAdoption: string;
  agreedToHomeVisit: boolean;
  [key: string]: unknown;
}

export interface Appointment {
  id: string;
  scheduledAt: Date;
  notes?: string;
}

export interface ApplicationProps {
  id: string;
  petId: string;
  adopterId: string;
  status: ApplicationStatus;
  answers: QuestionnaireAnswers;
  notes?: string;
  appointments: Appointment[];
  submittedAt: Date;
  updatedAt: Date;
}

export interface CreateApplicationProps {
  id: string;
  petId: string;
  adopterId: string;
  answers: QuestionnaireAnswers;
}

export class Application {
  private readonly props: ApplicationProps;

  private constructor(props: ApplicationProps) {
    this.props = props;
  }

  static create(input: CreateApplicationProps): Application {
    if (!input.answers.reasonForAdoption?.trim()) {
      throw new Error('Reason for adoption is required');
    }
    if (input.answers.hoursAlonePerDay < 0 || input.answers.hoursAlonePerDay > 24) {
      throw new Error('Hours alone per day must be between 0 and 24');
    }

    const now = new Date();
    return new Application({
      id: input.id,
      petId: input.petId,
      adopterId: input.adopterId,
      status: ApplicationStatus.pending(),
      answers: input.answers,
      appointments: [],
      submittedAt: now,
      updatedAt: now,
    });
  }

  static reconstitute(props: ApplicationProps): Application {
    return new Application(props);
  }

  // Getters
  get id(): string { return this.props.id; }
  get petId(): string { return this.props.petId; }
  get adopterId(): string { return this.props.adopterId; }
  get status(): ApplicationStatus { return this.props.status; }
  get answers(): QuestionnaireAnswers { return { ...this.props.answers }; }
  get notes(): string | undefined { return this.props.notes; }
  get appointments(): Appointment[] { return [...this.props.appointments]; }
  get submittedAt(): Date { return this.props.submittedAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  // Business logic
  canBeWithdrawnBy(userId: string): boolean {
    return (
      this.props.adopterId === userId &&
      !this.props.status.isTerminal()
    );
  }

  withdraw(adopterId: string): Application {
    if (!this.canBeWithdrawnBy(adopterId)) {
      throw new Error('Application cannot be withdrawn');
    }
    const newStatus = this.props.status.transitionTo(ApplicationStatusValue.WITHDRAWN);
    return Application.reconstitute({ ...this.props, status: newStatus, updatedAt: new Date() });
  }

  startReview(): Application {
    const newStatus = this.props.status.transitionTo(ApplicationStatusValue.UNDER_REVIEW);
    return Application.reconstitute({ ...this.props, status: newStatus, updatedAt: new Date() });
  }

  approve(notes?: string): Application {
    const newStatus = this.props.status.transitionTo(ApplicationStatusValue.APPROVED);
    return Application.reconstitute({
      ...this.props,
      status: newStatus,
      notes: notes ?? this.props.notes,
      updatedAt: new Date(),
    });
  }

  reject(notes?: string): Application {
    const newStatus = this.props.status.transitionTo(ApplicationStatusValue.REJECTED);
    return Application.reconstitute({
      ...this.props,
      status: newStatus,
      notes: notes ?? this.props.notes,
      updatedAt: new Date(),
    });
  }

  scheduleAppointment(appointment: Appointment): Application {
    if (!this.props.status.isUnderReview() && !this.props.status.isPending()) {
      throw new Error('Can only schedule appointments for active applications');
    }
    if (appointment.scheduledAt <= new Date()) {
      throw new Error('Appointment must be scheduled in the future');
    }
    const appointments = [...this.props.appointments, appointment];
    return Application.reconstitute({ ...this.props, appointments, updatedAt: new Date() });
  }

  addNotes(notes: string): Application {
    return Application.reconstitute({ ...this.props, notes, updatedAt: new Date() });
  }
}
