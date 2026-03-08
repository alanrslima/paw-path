import { vi } from "vitest";
import { User, UserRole } from "@domain/entities/User";
import { Pet, Species, Gender, Size } from "@domain/entities/Pet";
import { Shelter } from "@domain/entities/Shelter";
import { Application } from "@domain/entities/Application";
import { PetStatus } from "@domain/value-objects/PetStatus";
import { ApplicationStatusValue } from "@domain/value-objects/ApplicationStatus";
import { IUserRepository } from "@domain/repositories/IUserRepository";
import { IPetRepository } from "@domain/repositories/IPetRepository";
import { IApplicationRepository } from "@domain/repositories/IApplicationRepository";
import { IShelterRepository } from "@domain/repositories/IShelterRepository";
import { INotificationService } from "@application/services/INotificationService";
import { IPasswordService } from "@application/services/IPasswordService";
import { ITokenService } from "@application/services/ITokenService";
import { IStorageService } from "@application/services/IStorageService";

// ─── Entity builders ─────────────────────────────────────────────────────────

export function makeUser(
  overrides: Partial<{
    id: string;
    email: string;
    name: string;
    role: UserRole;
    isActive: boolean;
  }> = {},
): User {
  return User.create({
    id: overrides.id ?? "user-1",
    email: overrides.email ?? "user@example.com",
    passwordHash: "$2b$10$hashedpassword",
    name: overrides.name ?? "Jane Doe",
    role: overrides.role,
  });
}

export function makeShelter(
  overrides: Partial<{
    id: string;
    ownerId: string;
    isApproved: boolean;
  }> = {},
): Shelter {
  const shelter = Shelter.create({
    id: overrides.id ?? "shelter-1",
    name: "Happy Paws",
    address: {
      street: "1 Main St",
      city: "Springfield",
      state: "IL",
      zipCode: "62701",
    },
    phone: "555-0100",
    email: "info@happypaws.org",
    ownerId: overrides.ownerId ?? "user-1",
  });
  return overrides.isApproved ? shelter.approve() : shelter;
}

export function makePet(
  overrides: Partial<{
    id: string;
    shelterId: string;
    name: string;
    status: PetStatus;
  }> = {},
): Pet {
  const base = Pet.create({
    id: overrides.id ?? "pet-1",
    name: overrides.name ?? "Buddy",
    species: Species.DOG,
    ageInMonths: 24,
    gender: Gender.MALE,
    size: Size.MEDIUM,
    description: "A friendly dog looking for a home",
    shelterId: overrides.shelterId ?? "shelter-1",
  });
  return base;
}

export function makeApplication(
  overrides: Partial<{
    id: string;
    petId: string;
    adopterId: string;
    status: ApplicationStatusValue;
  }> = {},
): Application {
  const app = Application.create({
    id: overrides.id ?? "app-1",
    petId: overrides.petId ?? "pet-1",
    adopterId: overrides.adopterId ?? "adopter-1",
    answers: {
      hasOwnedPetsBefore: true,
      housingType: "house",
      hasYard: true,
      hoursAlonePerDay: 4,
      reasonForAdoption: "I have always loved dogs and have a big yard",
      agreedToHomeVisit: true,
    },
  });
  if (!overrides.status || overrides.status === ApplicationStatusValue.PENDING)
    return app;
  if (overrides.status === ApplicationStatusValue.UNDER_REVIEW)
    return app.startReview();
  if (overrides.status === ApplicationStatusValue.WITHDRAWN)
    return app.withdraw(app.adopterId);
  return app;
}

// ─── Mock repository factories ────────────────────────────────────────────────

export function mockUserRepository(
  overrides: Partial<IUserRepository> = {},
): IUserRepository {
  return {
    findById: vi.fn().mockResolvedValue(null),
    findByEmail: vi.fn().mockResolvedValue(null),
    findAll: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockResolvedValue(undefined),
    exists: vi.fn().mockResolvedValue(false),
    existsByEmail: vi.fn().mockResolvedValue(false),
    ...overrides,
  };
}

export function mockPetRepository(
  overrides: Partial<IPetRepository> = {},
): IPetRepository {
  return {
    findById: vi.fn().mockResolvedValue(null),
    findAll: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    }),
    findByShelterId: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
    exists: vi.fn().mockResolvedValue(false),
    ...overrides,
  };
}

export function mockApplicationRepository(
  overrides: Partial<IApplicationRepository> = {},
): IApplicationRepository {
  return {
    findById: vi.fn().mockResolvedValue(null),
    findAll: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    }),
    findByAdopterAndPet: vi.fn().mockResolvedValue(null),
    save: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockResolvedValue(undefined),
    exists: vi.fn().mockResolvedValue(false),
    ...overrides,
  };
}

export function mockShelterRepository(
  overrides: Partial<IShelterRepository> = {},
): IShelterRepository {
  return {
    findById: vi.fn().mockResolvedValue(null),
    findByOwnerId: vi.fn().mockResolvedValue(null),
    findAll: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    }),
    save: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockResolvedValue(undefined),
    exists: vi.fn().mockResolvedValue(false),
    existsByOwnerId: vi.fn().mockResolvedValue(false),
    ...overrides,
  };
}

export function mockNotificationService(
  overrides: Partial<INotificationService> = {},
): INotificationService {
  return {
    sendEmail: vi.fn().mockResolvedValue(undefined),
    sendInApp: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

export function mockPasswordService(
  overrides: Partial<IPasswordService> = {},
): IPasswordService {
  return {
    hash: vi.fn().mockResolvedValue("$2b$10$hashed"),
    compare: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

export function mockTokenService(
  overrides: Partial<ITokenService> = {},
): ITokenService {
  return {
    generateAccessToken: vi.fn().mockReturnValue("access-token"),
    generateRefreshToken: vi.fn().mockReturnValue("refresh-token"),
    verifyAccessToken: vi.fn().mockReturnValue({
      userId: "user-1",
      email: "u@e.com",
      role: UserRole.ADOPTER,
    }),
    verifyRefreshToken: vi.fn().mockReturnValue({
      userId: "user-1",
      email: "u@e.com",
      role: UserRole.ADOPTER,
    }),
    storeRefreshToken: vi.fn().mockResolvedValue(undefined),
    getStoredRefreshToken: vi.fn().mockResolvedValue("refresh-token"),
    revokeRefreshToken: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

export function mockStorageService(
  overrides: Partial<IStorageService> = {},
): IStorageService {
  return {
    upload: vi.fn().mockResolvedValue({
      url: "https://s3.example.com/photo.jpg",
      key: "pets/pet-1/photo.jpg",
    }),
    delete: vi.fn().mockResolvedValue(undefined),
    getSignedUrl: vi.fn().mockResolvedValue("https://s3.example.com/signed"),
    ...overrides,
  };
}
