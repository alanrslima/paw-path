export enum PetStatusValue {
  AVAILABLE = 'AVAILABLE',
  ON_HOLD = 'ON_HOLD',
  ADOPTED = 'ADOPTED',
}

const ALLOWED_TRANSITIONS: Record<PetStatusValue, PetStatusValue[]> = {
  [PetStatusValue.AVAILABLE]: [PetStatusValue.ON_HOLD],
  [PetStatusValue.ON_HOLD]: [PetStatusValue.AVAILABLE, PetStatusValue.ADOPTED],
  [PetStatusValue.ADOPTED]: [],
};

export class PetStatus {
  private readonly _value: PetStatusValue;

  private constructor(value: PetStatusValue) {
    this._value = value;
  }

  static create(value: PetStatusValue): PetStatus {
    return new PetStatus(value);
  }

  static available(): PetStatus {
    return new PetStatus(PetStatusValue.AVAILABLE);
  }

  static onHold(): PetStatus {
    return new PetStatus(PetStatusValue.ON_HOLD);
  }

  static adopted(): PetStatus {
    return new PetStatus(PetStatusValue.ADOPTED);
  }

  get value(): PetStatusValue {
    return this._value;
  }

  isAvailable(): boolean {
    return this._value === PetStatusValue.AVAILABLE;
  }

  isOnHold(): boolean {
    return this._value === PetStatusValue.ON_HOLD;
  }

  isAdopted(): boolean {
    return this._value === PetStatusValue.ADOPTED;
  }

  canTransitionTo(next: PetStatusValue): boolean {
    return ALLOWED_TRANSITIONS[this._value].includes(next);
  }

  transitionTo(next: PetStatusValue): PetStatus {
    if (!this.canTransitionTo(next)) {
      throw new Error(
        `Invalid status transition: ${this._value} → ${next}`,
      );
    }
    return new PetStatus(next);
  }

  equals(other: PetStatus): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
