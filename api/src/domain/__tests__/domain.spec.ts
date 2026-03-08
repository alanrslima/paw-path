import { describe, it, expect } from 'vitest';
import { Email } from '../value-objects/Email';
import { PetStatus, PetStatusValue } from '../value-objects/PetStatus';
import { ApplicationStatus, ApplicationStatusValue } from '../value-objects/ApplicationStatus';
import { User, UserRole } from '../entities/User';
import { Pet, Species, Gender, Size } from '../entities/Pet';
import { Shelter } from '../entities/Shelter';
import { Application } from '../entities/Application';

// ─── Email ────────────────────────────────────────────────────────────────────

describe('Email', () => {
  it('creates valid email', () => {
    const email = Email.create('User@Example.COM');
    expect(email.value).toBe('user@example.com');
  });

  it('throws on invalid email', () => {
    expect(() => Email.create('not-an-email')).toThrow();
    expect(() => Email.create('')).toThrow();
    expect(() => Email.create('missing@')).toThrow();
  });

  it('equals compares by value', () => {
    const a = Email.create('a@b.com');
    const b = Email.create('A@B.COM');
    expect(a.equals(b)).toBe(true);
  });
});

// ─── PetStatus ────────────────────────────────────────────────────────────────

describe('PetStatus', () => {
  it('starts as available', () => {
    const status = PetStatus.available();
    expect(status.isAvailable()).toBe(true);
  });

  it('allows AVAILABLE → ON_HOLD transition', () => {
    const status = PetStatus.available();
    const next = status.transitionTo(PetStatusValue.ON_HOLD);
    expect(next.isOnHold()).toBe(true);
  });

  it('allows ON_HOLD → ADOPTED transition', () => {
    const status = PetStatus.onHold();
    const next = status.transitionTo(PetStatusValue.ADOPTED);
    expect(next.isAdopted()).toBe(true);
  });

  it('allows ON_HOLD → AVAILABLE transition', () => {
    const status = PetStatus.onHold();
    const next = status.transitionTo(PetStatusValue.AVAILABLE);
    expect(next.isAvailable()).toBe(true);
  });

  it('throws on invalid AVAILABLE → ADOPTED transition', () => {
    const status = PetStatus.available();
    expect(() => status.transitionTo(PetStatusValue.ADOPTED)).toThrow();
  });

  it('throws on any transition from ADOPTED', () => {
    const status = PetStatus.adopted();
    expect(() => status.transitionTo(PetStatusValue.AVAILABLE)).toThrow();
    expect(() => status.transitionTo(PetStatusValue.ON_HOLD)).toThrow();
  });
});

// ─── ApplicationStatus ────────────────────────────────────────────────────────

describe('ApplicationStatus', () => {
  it('starts as pending', () => {
    const status = ApplicationStatus.pending();
    expect(status.isPending()).toBe(true);
  });

  it('transitions PENDING → UNDER_REVIEW', () => {
    const next = ApplicationStatus.pending().transitionTo(ApplicationStatusValue.UNDER_REVIEW);
    expect(next.isUnderReview()).toBe(true);
  });

  it('transitions PENDING → WITHDRAWN', () => {
    const next = ApplicationStatus.pending().transitionTo(ApplicationStatusValue.WITHDRAWN);
    expect(next.isWithdrawn()).toBe(true);
  });

  it('transitions UNDER_REVIEW → APPROVED', () => {
    const underReview = ApplicationStatus.create(ApplicationStatusValue.UNDER_REVIEW);
    const next = underReview.transitionTo(ApplicationStatusValue.APPROVED);
    expect(next.isApproved()).toBe(true);
  });

  it('marks terminal statuses correctly', () => {
    expect(ApplicationStatus.create(ApplicationStatusValue.APPROVED).isTerminal()).toBe(true);
    expect(ApplicationStatus.create(ApplicationStatusValue.REJECTED).isTerminal()).toBe(true);
    expect(ApplicationStatus.create(ApplicationStatusValue.WITHDRAWN).isTerminal()).toBe(true);
    expect(ApplicationStatus.pending().isTerminal()).toBe(false);
  });

  it('throws on invalid PENDING → APPROVED transition', () => {
    expect(() =>
      ApplicationStatus.pending().transitionTo(ApplicationStatusValue.APPROVED),
    ).toThrow();
  });
});

// ─── User ─────────────────────────────────────────────────────────────────────

describe('User', () => {
  const makeUser = (overrides = {}) =>
    User.create({
      id: 'user-1',
      email: 'john@example.com',
      passwordHash: 'hash',
      name: 'John Doe',
      ...overrides,
    });

  it('creates adopter by default', () => {
    const user = makeUser();
    expect(user.isAdopter()).toBe(true);
    expect(user.role).toBe(UserRole.ADOPTER);
  });

  it('creates with specified role', () => {
    const user = makeUser({ role: UserRole.ADMIN });
    expect(user.isAdmin()).toBe(true);
  });

  it('normalizes email on creation', () => {
    const user = makeUser({ email: 'UPPER@EXAMPLE.COM' });
    expect(user.email.value).toBe('upper@example.com');
  });

  it('deactivates an active user', () => {
    const user = makeUser();
    const deactivated = user.deactivate();
    expect(deactivated.isActive).toBe(false);
  });

  it('throws when deactivating already inactive user', () => {
    const user = makeUser();
    const deactivated = user.deactivate();
    expect(() => deactivated.deactivate()).toThrow();
  });

  it('changes role immutably', () => {
    const user = makeUser();
    const admin = user.changeRole(UserRole.ADMIN);
    expect(admin.isAdmin()).toBe(true);
    expect(user.isAdopter()).toBe(true); // original unchanged
  });
});

// ─── Pet ──────────────────────────────────────────────────────────────────────

describe('Pet', () => {
  const makePet = (overrides = {}) =>
    Pet.create({
      id: 'pet-1',
      name: 'Buddy',
      species: Species.DOG,
      ageInMonths: 24,
      gender: Gender.MALE,
      size: Size.MEDIUM,
      description: 'A friendly dog',
      shelterId: 'shelter-1',
      ...overrides,
    });

  it('creates pet with available status', () => {
    const pet = makePet();
    expect(pet.isAvailable()).toBe(true);
  });

  it('throws on negative age', () => {
    expect(() => makePet({ ageInMonths: -1 })).toThrow();
  });

  it('throws on empty name', () => {
    expect(() => makePet({ name: '   ' })).toThrow();
  });

  it('computes age label correctly', () => {
    expect(makePet({ ageInMonths: 6 }).ageLabel).toBe('6 months');
    expect(makePet({ ageInMonths: 12 }).ageLabel).toBe('1 year');
    expect(makePet({ ageInMonths: 24 }).ageLabel).toBe('2 years');
  });

  it('transitions to on-hold', () => {
    const pet = makePet().putOnHold();
    expect(pet.status.isOnHold()).toBe(true);
  });

  it('marks as adopted from on-hold', () => {
    const pet = makePet().putOnHold().markAsAdopted();
    expect(pet.status.isAdopted()).toBe(true);
  });

  it('throws on invalid status transition', () => {
    expect(() => makePet().markAsAdopted()).toThrow();
  });

  it('adds photos immutably', () => {
    const photo = { id: 'photo-1', url: 'http://example.com/img.jpg', isPrimary: true };
    const pet = makePet().addPhoto(photo);
    expect(pet.photos).toHaveLength(1);
    expect(pet.primaryPhoto?.id).toBe('photo-1');
    expect(makePet().photos).toHaveLength(0); // original unchanged
  });

  it('throws on duplicate photo id', () => {
    const photo = { id: 'photo-1', url: 'http://example.com/img.jpg', isPrimary: false };
    const pet = makePet().addPhoto(photo);
    expect(() => pet.addPhoto(photo)).toThrow();
  });
});

// ─── Shelter ──────────────────────────────────────────────────────────────────

describe('Shelter', () => {
  const makeShelter = (overrides = {}) =>
    Shelter.create({
      id: 'shelter-1',
      name: 'Happy Paws',
      address: { street: '123 Main St', city: 'Springfield', state: 'IL', zipCode: '62701' },
      phone: '555-1234',
      email: 'info@happypaws.org',
      ownerId: 'user-1',
      ...overrides,
    });

  it('creates unapproved by default', () => {
    const shelter = makeShelter();
    expect(shelter.isApproved).toBe(false);
  });

  it('approves shelter', () => {
    const shelter = makeShelter().approve();
    expect(shelter.isApproved).toBe(true);
  });

  it('throws when approving already-approved shelter', () => {
    expect(() => makeShelter().approve().approve()).toThrow();
  });

  it('throws on empty name', () => {
    expect(() => makeShelter({ name: '' })).toThrow();
  });
});

// ─── Application ──────────────────────────────────────────────────────────────

describe('Application', () => {
  const validAnswers = {
    hasOwnedPetsBefore: true,
    housingType: 'house' as const,
    hasYard: true,
    hoursAlonePerDay: 4,
    reasonForAdoption: 'I love dogs and want a companion',
    agreedToHomeVisit: true,
  };

  const makeApp = (overrides = {}) =>
    Application.create({
      id: 'app-1',
      petId: 'pet-1',
      adopterId: 'user-1',
      answers: validAnswers,
      ...overrides,
    });

  it('creates with PENDING status', () => {
    const app = makeApp();
    expect(app.status.isPending()).toBe(true);
  });

  it('throws on empty reason for adoption', () => {
    expect(() =>
      makeApp({ answers: { ...validAnswers, reasonForAdoption: '' } }),
    ).toThrow();
  });

  it('throws on invalid hours alone', () => {
    expect(() =>
      makeApp({ answers: { ...validAnswers, hoursAlonePerDay: 25 } }),
    ).toThrow();
  });

  it('can be withdrawn by adopter', () => {
    const app = makeApp();
    const withdrawn = app.withdraw('user-1');
    expect(withdrawn.status.isWithdrawn()).toBe(true);
  });

  it('cannot be withdrawn by another user', () => {
    expect(() => makeApp().withdraw('other-user')).toThrow();
  });

  it('progresses through review workflow', () => {
    const app = makeApp()
      .startReview()
      .approve('Looks great!');
    expect(app.status.isApproved()).toBe(true);
    expect(app.notes).toBe('Looks great!');
  });

  it('cannot schedule appointment in the past', () => {
    const pastDate = new Date('2000-01-01');
    const app = makeApp().startReview();
    expect(() =>
      app.scheduleAppointment({ id: 'apt-1', scheduledAt: pastDate }),
    ).toThrow();
  });

  it('schedules future appointment', () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const app = makeApp()
      .startReview()
      .scheduleAppointment({ id: 'apt-1', scheduledAt: futureDate });
    expect(app.appointments).toHaveLength(1);
  });
});
