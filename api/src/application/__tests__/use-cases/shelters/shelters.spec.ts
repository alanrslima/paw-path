import { describe, it, expect, vi } from "vitest";
import { CreateShelterUseCase } from "@application/use-cases/shelters/CreateShelterUseCase";
import { ApproveShelterUseCase } from "@application/use-cases/shelters/ApproveShelterUseCase";
import { GetSheltersUseCase } from "@application/use-cases/shelters/GetSheltersUseCase";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@application/errors/AppError";
import {
  makeUser,
  makeShelter,
  mockShelterRepository,
  mockUserRepository,
  mockNotificationService,
} from "../../helpers";

const validShelterInput = {
  name: "Happy Paws Rescue",
  address: {
    street: "1 Bark Ave",
    city: "Dogtown",
    state: "CA",
    zipCode: "90210",
  },
  phone: "555-0199",
  email: "contact@happypaws.org",
};

// ─── CreateShelterUseCase ─────────────────────────────────────────────────────

describe("CreateShelterUseCase", () => {
  it("creates shelter for new owner", async () => {
    const shelterRepo = mockShelterRepository({
      existsByOwnerId: vi.fn().mockResolvedValue(false),
    });
    const useCase = new CreateShelterUseCase(shelterRepo);

    const result = await useCase.execute(validShelterInput, "user-1");

    expect(result.name).toBe("Happy Paws Rescue");
    expect(result.isApproved).toBe(false);
    expect(shelterRepo.save).toHaveBeenCalledOnce();
  });

  it("throws ConflictError when user already owns a shelter", async () => {
    const shelterRepo = mockShelterRepository({
      existsByOwnerId: vi.fn().mockResolvedValue(true),
    });
    const useCase = new CreateShelterUseCase(shelterRepo);

    await expect(useCase.execute(validShelterInput, "user-1")).rejects.toThrow(
      ConflictError,
    );
  });

  it("throws ValidationError on missing required fields", async () => {
    const useCase = new CreateShelterUseCase(mockShelterRepository());
    await expect(
      useCase.execute({ ...validShelterInput, name: "" }, "user-1"),
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid website URL", async () => {
    const shelterRepo = mockShelterRepository({
      existsByOwnerId: vi.fn().mockResolvedValue(false),
    });
    const useCase = new CreateShelterUseCase(shelterRepo);

    await expect(
      useCase.execute({ ...validShelterInput, website: "not-a-url" }, "user-1"),
    ).rejects.toThrow(ValidationError);
  });
});

// ─── ApproveShelterUseCase ────────────────────────────────────────────────────

describe("ApproveShelterUseCase", () => {
  it("approves a pending shelter", async () => {
    const shelter = makeShelter({ ownerId: "owner-1", isApproved: false });
    const owner = makeUser({ id: "owner-1", email: "owner@example.com" });
    const shelterRepo = mockShelterRepository({
      findById: vi.fn().mockResolvedValue(shelter),
    });
    const userRepo = mockUserRepository({
      findById: vi.fn().mockResolvedValue(owner),
    });
    const notifications = mockNotificationService();
    const useCase = new ApproveShelterUseCase(
      shelterRepo,
      userRepo,
      notifications,
    );

    const result = await useCase.execute("shelter-1");

    expect(result.isApproved).toBe(true);
    expect(shelterRepo.update).toHaveBeenCalledOnce();
  });

  it("sends email and in-app notification to owner on approval", async () => {
    const shelter = makeShelter({ ownerId: "owner-1", isApproved: false });
    const owner = makeUser({ id: "owner-1", email: "owner@example.com" });
    const shelterRepo = mockShelterRepository({
      findById: vi.fn().mockResolvedValue(shelter),
    });
    const userRepo = mockUserRepository({
      findById: vi.fn().mockResolvedValue(owner),
    });
    const notifications = mockNotificationService();
    const useCase = new ApproveShelterUseCase(
      shelterRepo,
      userRepo,
      notifications,
    );

    await useCase.execute("shelter-1");

    expect(notifications.sendEmail).toHaveBeenCalledOnce();
    expect(notifications.sendInApp).toHaveBeenCalledOnce();
  });

  it("throws NotFoundError when shelter does not exist", async () => {
    const useCase = new ApproveShelterUseCase(
      mockShelterRepository(),
      mockUserRepository(),
      mockNotificationService(),
    );
    await expect(useCase.execute("ghost")).rejects.toThrow(NotFoundError);
  });

  it("throws when approving already-approved shelter", async () => {
    const shelter = makeShelter({ isApproved: true });
    const shelterRepo = mockShelterRepository({
      findById: vi.fn().mockResolvedValue(shelter),
    });
    const useCase = new ApproveShelterUseCase(
      shelterRepo,
      mockUserRepository(),
      mockNotificationService(),
    );

    await expect(useCase.execute("shelter-1")).rejects.toThrow();
  });
});

// ─── GetSheltersUseCase ───────────────────────────────────────────────────────

describe("GetSheltersUseCase", () => {
  it("returns paginated shelter summaries", async () => {
    const shelter = makeShelter({ isApproved: true });
    const shelterRepo = mockShelterRepository({
      findAll: vi.fn().mockResolvedValue({
        items: [shelter],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      }),
    });
    const useCase = new GetSheltersUseCase(shelterRepo);

    const result = await useCase.execute({});
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it("defaults to approved-only when no filter provided", async () => {
    const shelterRepo = mockShelterRepository();
    const useCase = new GetSheltersUseCase(shelterRepo);

    await useCase.execute({});

    expect(shelterRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ isApproved: true }),
      expect.any(Object),
    );
  });
});
