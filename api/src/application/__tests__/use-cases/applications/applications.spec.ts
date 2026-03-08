import { describe, it, expect, vi } from "vitest";
import { SubmitApplicationUseCase } from "@application/use-cases/applications/SubmitApplicationUseCase";
import { ReviewApplicationUseCase } from "@application/use-cases/applications/ReviewApplicationUseCase";
import { WithdrawApplicationUseCase } from "@application/use-cases/applications/WithdrawApplicationUseCase";
import { GetApplicationsUseCase } from "@application/use-cases/applications/GetApplicationsUseCase";
import { ApplicationStatusValue } from "@domain/value-objects/ApplicationStatus";
import { UserRole } from "@domain/entities/User";
import {
  NotFoundError,
  ConflictError,
  BusinessRuleError,
  ForbiddenError,
} from "@application/errors/AppError";
import {
  makeUser,
  makePet,
  makeShelter,
  makeApplication,
  mockApplicationRepository,
  mockPetRepository,
  mockUserRepository,
  mockShelterRepository,
  mockNotificationService,
} from "../../helpers";

const validAnswers = {
  hasOwnedPetsBefore: true,
  housingType: "house" as const,
  hasYard: true,
  hoursAlonePerDay: 4,
  reasonForAdoption: "I have always loved dogs and have a large yard",
  agreedToHomeVisit: true,
};

// ─── SubmitApplicationUseCase ─────────────────────────────────────────────────

describe("SubmitApplicationUseCase", () => {
  function makeUseCase(
    overrides: {
      petRepo?: ReturnType<typeof mockPetRepository>;
      userRepo?: ReturnType<typeof mockUserRepository>;
      appRepo?: ReturnType<typeof mockApplicationRepository>;
      shelterRepo?: ReturnType<typeof mockShelterRepository>;
    } = {},
  ) {
    return new SubmitApplicationUseCase(
      overrides.appRepo ?? mockApplicationRepository(),
      overrides.petRepo ?? mockPetRepository(),
      overrides.userRepo ?? mockUserRepository(),
      overrides.shelterRepo ?? mockShelterRepository(),
      mockNotificationService(),
    );
  }

  it("creates application when pet is available", async () => {
    const pet = makePet();
    const adopter = makeUser({ id: "adopter-1" });
    const appRepo = mockApplicationRepository();
    const useCase = makeUseCase({
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      userRepo: mockUserRepository({
        findById: vi.fn().mockResolvedValue(adopter),
      }),
      appRepo,
    });

    const result = await useCase.execute(
      { petId: "pet-1", answers: validAnswers },
      "adopter-1",
    );

    expect(result.status).toBe(ApplicationStatusValue.PENDING);
    expect(appRepo.save).toHaveBeenCalledOnce();
  });

  it("throws NotFoundError when pet does not exist", async () => {
    const useCase = makeUseCase();
    await expect(
      useCase.execute({ petId: "ghost", answers: validAnswers }, "adopter-1"),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws BusinessRuleError when pet is not available", async () => {
    const pet = makePet().putOnHold();
    const useCase = makeUseCase({
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      userRepo: mockUserRepository({
        findById: vi.fn().mockResolvedValue(makeUser()),
      }),
    });
    await expect(
      useCase.execute({ petId: "pet-1", answers: validAnswers }, "adopter-1"),
    ).rejects.toThrow(BusinessRuleError);
  });

  it("throws ConflictError when active application already exists", async () => {
    const pet = makePet();
    const adopter = makeUser({ id: "adopter-1" });
    const existingApp = makeApplication({
      adopterId: "adopter-1",
      petId: "pet-1",
    });
    const useCase = makeUseCase({
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      userRepo: mockUserRepository({
        findById: vi.fn().mockResolvedValue(adopter),
      }),
      appRepo: mockApplicationRepository({
        findByAdopterAndPet: vi.fn().mockResolvedValue(existingApp),
      }),
    });
    await expect(
      useCase.execute({ petId: "pet-1", answers: validAnswers }, "adopter-1"),
    ).rejects.toThrow(ConflictError);
  });

  it("allows re-application after withdrawn application", async () => {
    const pet = makePet();
    const adopter = makeUser({ id: "adopter-1" });
    const withdrawnApp = makeApplication({
      status: ApplicationStatusValue.WITHDRAWN,
    });
    const appRepo = mockApplicationRepository({
      findByAdopterAndPet: vi.fn().mockResolvedValue(withdrawnApp),
    });
    const useCase = makeUseCase({
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      userRepo: mockUserRepository({
        findById: vi.fn().mockResolvedValue(adopter),
      }),
      appRepo,
    });

    const result = await useCase.execute(
      { petId: "pet-1", answers: validAnswers },
      "adopter-1",
    );
    expect(result.status).toBe(ApplicationStatusValue.PENDING);
  });

  it("sends notification to shelter owner on submit", async () => {
    const pet = makePet({ shelterId: "shelter-1" });
    const adopter = makeUser({ id: "adopter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "owner-1" });
    const owner = makeUser({ id: "owner-1", email: "owner@shelter.com" });
    const notifications = mockNotificationService();

    const useCase = new SubmitApplicationUseCase(
      mockApplicationRepository(),
      mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      mockUserRepository({
        findById: vi
          .fn()
          .mockResolvedValueOnce(adopter)
          .mockResolvedValueOnce(owner),
      }),
      mockShelterRepository({ findById: vi.fn().mockResolvedValue(shelter) }),
      notifications,
    );

    await useCase.execute(
      { petId: "pet-1", answers: validAnswers },
      "adopter-1",
    );
    expect(notifications.sendEmail).toHaveBeenCalledOnce();
    expect(notifications.sendInApp).toHaveBeenCalledOnce();
  });
});

// ─── ReviewApplicationUseCase ─────────────────────────────────────────────────

describe("ReviewApplicationUseCase", () => {
  function makeUseCase(
    overrides: {
      appRepo?: ReturnType<typeof mockApplicationRepository>;
      petRepo?: ReturnType<typeof mockPetRepository>;
      userRepo?: ReturnType<typeof mockUserRepository>;
      shelterRepo?: ReturnType<typeof mockShelterRepository>;
    } = {},
  ) {
    return new ReviewApplicationUseCase(
      overrides.appRepo ?? mockApplicationRepository(),
      overrides.petRepo ?? mockPetRepository(),
      overrides.userRepo ?? mockUserRepository(),
      overrides.shelterRepo ?? mockShelterRepository(),
      mockNotificationService(),
    );
  }

  it("moves application to UNDER_REVIEW", async () => {
    const application = makeApplication();
    const pet = makePet({ shelterId: "shelter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const appRepo = mockApplicationRepository({
      findById: vi.fn().mockResolvedValue(application),
    });
    const useCase = makeUseCase({
      appRepo,
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      shelterRepo: mockShelterRepository({
        findByOwnerId: vi.fn().mockResolvedValue(shelter),
      }),
      userRepo: mockUserRepository({
        findById: vi.fn().mockResolvedValue(makeUser()),
      }),
    });

    const result = await useCase.execute(
      "app-1",
      { status: ApplicationStatusValue.UNDER_REVIEW },
      { id: "staff-1", role: UserRole.SHELTER_STAFF },
    );

    expect(result.status).toBe(ApplicationStatusValue.UNDER_REVIEW);
    expect(appRepo.update).toHaveBeenCalledOnce();
  });

  it("puts pet on hold when application is approved", async () => {
    const application = makeApplication({
      status: ApplicationStatusValue.UNDER_REVIEW,
    });
    const pet = makePet({ shelterId: "shelter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const useCase = makeUseCase({
      appRepo: mockApplicationRepository({
        findById: vi.fn().mockResolvedValue(application),
      }),
      petRepo,
      shelterRepo: mockShelterRepository({
        findByOwnerId: vi.fn().mockResolvedValue(shelter),
      }),
      userRepo: mockUserRepository({
        findById: vi.fn().mockResolvedValue(makeUser()),
      }),
    });

    await useCase.execute(
      "app-1",
      { status: ApplicationStatusValue.APPROVED },
      { id: "staff-1", role: UserRole.SHELTER_STAFF },
    );

    expect(petRepo.update).toHaveBeenCalledOnce();
    const updatedPet = (petRepo.update as ReturnType<typeof vi.fn>).mock
      .calls[0][0];
    expect(updatedPet.status.isOnHold()).toBe(true);
  });

  it("throws ForbiddenError when staff reviews another shelter's application", async () => {
    const application = makeApplication();
    const pet = makePet({ shelterId: "shelter-other" });
    const shelter = makeShelter({ id: "shelter-mine", ownerId: "staff-1" });
    const useCase = makeUseCase({
      appRepo: mockApplicationRepository({
        findById: vi.fn().mockResolvedValue(application),
      }),
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      shelterRepo: mockShelterRepository({
        findByOwnerId: vi.fn().mockResolvedValue(shelter),
      }),
    });

    await expect(
      useCase.execute(
        "app-1",
        { status: ApplicationStatusValue.UNDER_REVIEW },
        { id: "staff-1", role: UserRole.SHELTER_STAFF },
      ),
    ).rejects.toThrow(ForbiddenError);
  });

  it("throws BusinessRuleError when application is already terminal", async () => {
    const application = makeApplication({
      status: ApplicationStatusValue.WITHDRAWN,
    });
    const pet = makePet({ shelterId: "shelter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const useCase = makeUseCase({
      appRepo: mockApplicationRepository({
        findById: vi.fn().mockResolvedValue(application),
      }),
      petRepo: mockPetRepository({ findById: vi.fn().mockResolvedValue(pet) }),
      shelterRepo: mockShelterRepository({
        findByOwnerId: vi.fn().mockResolvedValue(shelter),
      }),
    });

    await expect(
      useCase.execute(
        "app-1",
        { status: ApplicationStatusValue.APPROVED },
        { id: "staff-1", role: UserRole.SHELTER_STAFF },
      ),
    ).rejects.toThrow(BusinessRuleError);
  });
});

// ─── WithdrawApplicationUseCase ───────────────────────────────────────────────

describe("WithdrawApplicationUseCase", () => {
  it("withdraws own pending application", async () => {
    const application = makeApplication({ adopterId: "adopter-1" });
    const appRepo = mockApplicationRepository({
      findById: vi.fn().mockResolvedValue(application),
    });
    const useCase = new WithdrawApplicationUseCase(
      appRepo,
      mockPetRepository(),
      mockNotificationService(),
    );

    const result = await useCase.execute("app-1", "adopter-1");
    expect(result.status).toBe(ApplicationStatusValue.WITHDRAWN);
    expect(appRepo.update).toHaveBeenCalledOnce();
  });

  it("throws ForbiddenError when withdrawing another user's application", async () => {
    const application = makeApplication({ adopterId: "adopter-1" });
    const appRepo = mockApplicationRepository({
      findById: vi.fn().mockResolvedValue(application),
    });
    const useCase = new WithdrawApplicationUseCase(
      appRepo,
      mockPetRepository(),
      mockNotificationService(),
    );

    await expect(useCase.execute("app-1", "other-user")).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("releases pet from hold when approved application is withdrawn", async () => {
    const application = makeApplication({
      status: ApplicationStatusValue.UNDER_REVIEW,
    });
    const approved = application.approve();
    const pet = makePet().putOnHold();
    const appRepo = mockApplicationRepository({
      findById: vi.fn().mockResolvedValue(approved),
    });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const useCase = new WithdrawApplicationUseCase(
      appRepo,
      petRepo,
      mockNotificationService(),
    );

    await useCase.execute("app-1", approved.adopterId);
    expect(petRepo.update).toHaveBeenCalledOnce();
    const updatedPet = (petRepo.update as ReturnType<typeof vi.fn>).mock
      .calls[0][0];
    expect(updatedPet.status.isAvailable()).toBe(true);
  });
});

// ─── GetApplicationsUseCase ───────────────────────────────────────────────────

describe("GetApplicationsUseCase", () => {
  it("scopes results to adopter when role is ADOPTER", async () => {
    const appRepo = mockApplicationRepository();
    const useCase = new GetApplicationsUseCase(
      appRepo,
      mockShelterRepository(),
    );

    await useCase.execute({}, { id: "adopter-1", role: UserRole.ADOPTER });

    expect(appRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ adopterId: "adopter-1" }),
      expect.any(Object),
    );
  });

  it("scopes results to shelter when role is SHELTER_STAFF", async () => {
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const appRepo = mockApplicationRepository();
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const useCase = new GetApplicationsUseCase(appRepo, shelterRepo);

    await useCase.execute({}, { id: "staff-1", role: UserRole.SHELTER_STAFF });

    expect(appRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ shelterId: "shelter-1" }),
      expect.any(Object),
    );
  });

  it("returns all applications for ADMIN", async () => {
    const appRepo = mockApplicationRepository();
    const useCase = new GetApplicationsUseCase(
      appRepo,
      mockShelterRepository(),
    );

    await useCase.execute({}, { id: "admin-1", role: UserRole.ADMIN });

    const callArgs = (appRepo.findAll as ReturnType<typeof vi.fn>).mock
      .calls[0][0];
    expect(callArgs.adopterId).toBeUndefined();
    expect(callArgs.shelterId).toBeUndefined();
  });
});
