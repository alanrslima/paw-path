export enum ApplicationStatusValue {
  PENDING = 'PENDING',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
}

const ALLOWED_TRANSITIONS: Record<ApplicationStatusValue, ApplicationStatusValue[]> = {
  [ApplicationStatusValue.PENDING]: [
    ApplicationStatusValue.UNDER_REVIEW,
    ApplicationStatusValue.WITHDRAWN,
  ],
  [ApplicationStatusValue.UNDER_REVIEW]: [
    ApplicationStatusValue.APPROVED,
    ApplicationStatusValue.REJECTED,
    ApplicationStatusValue.WITHDRAWN,
  ],
  [ApplicationStatusValue.APPROVED]: [],
  [ApplicationStatusValue.REJECTED]: [],
  [ApplicationStatusValue.WITHDRAWN]: [],
};

export class ApplicationStatus {
  private readonly _value: ApplicationStatusValue;

  private constructor(value: ApplicationStatusValue) {
    this._value = value;
  }

  static create(value: ApplicationStatusValue): ApplicationStatus {
    return new ApplicationStatus(value);
  }

  static pending(): ApplicationStatus {
    return new ApplicationStatus(ApplicationStatusValue.PENDING);
  }

  get value(): ApplicationStatusValue {
    return this._value;
  }

  isPending(): boolean {
    return this._value === ApplicationStatusValue.PENDING;
  }

  isUnderReview(): boolean {
    return this._value === ApplicationStatusValue.UNDER_REVIEW;
  }

  isApproved(): boolean {
    return this._value === ApplicationStatusValue.APPROVED;
  }

  isRejected(): boolean {
    return this._value === ApplicationStatusValue.REJECTED;
  }

  isWithdrawn(): boolean {
    return this._value === ApplicationStatusValue.WITHDRAWN;
  }

  isTerminal(): boolean {
    return (
      this._value === ApplicationStatusValue.APPROVED ||
      this._value === ApplicationStatusValue.REJECTED ||
      this._value === ApplicationStatusValue.WITHDRAWN
    );
  }

  canTransitionTo(next: ApplicationStatusValue): boolean {
    return ALLOWED_TRANSITIONS[this._value].includes(next);
  }

  transitionTo(next: ApplicationStatusValue): ApplicationStatus {
    if (!this.canTransitionTo(next)) {
      throw new Error(
        `Invalid application status transition: ${this._value} → ${next}`,
      );
    }
    return new ApplicationStatus(next);
  }

  equals(other: ApplicationStatus): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
