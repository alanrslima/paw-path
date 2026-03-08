import { describe, it, expect, vi } from "vitest";
import { CreatePetUseCase } from "@application/use-cases/pets/CreatePetUseCase";
import { UpdatePetUseCase } from "@application/use-cases/pets/UpdatePetUseCase";
import { DeletePetUseCase } from "@application/use-cases/pets/DeletePetUseCase";
import { SearchPetsUseCase } from "@application/use-cases/pets/SearchPetsUseCase";
import { UploadPetPhotoUseCase } from "@application/use-cases/pets/UploadPetPhotoUseCase";
import { Species, Gender, Size } from "@domain/entities/Pet";
import {
  NotFoundError,
  ForbiddenError,
  BusinessRuleError,
  ValidationError,
} from "@application/errors/AppError";
import {
  makePet,
  makeShelter,
  mockPetRepository,
  mockShelterRepository,
  mockApplicationRepository,
  mockStorageService,
} from "../../helpers";
import { UserRole } from "@domain/entities/User";

const validPetInput = {
  name: "Max",
  species: Species.DOG,
  ageInMonths: 18,
  gender: Gender.MALE,
  size: Size.LARGE,
  description: "A wonderful and energetic labrador mix",
};

// ─── CreatePetUseCase ─────────────────────────────────────────────────────────

describe("CreatePetUseCase", () => {
  it("creates pet for shelter owner", async () => {
    const shelter = makeShelter({ ownerId: "staff-1", isApproved: true });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const petRepo = mockPetRepository();
    const useCase = new CreatePetUseCase(petRepo, shelterRepo);

    const result = await useCase.execute(validPetInput, "staff-1");

    expect(result.name).toBe("Max");
    expect(result.status).toBe("AVAILABLE");
    expect(petRepo.save).toHaveBeenCalledOnce();
  });

  it("throws NotFoundError when user has no shelter", async () => {
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(null),
    });
    const useCase = new CreatePetUseCase(mockPetRepository(), shelterRepo);
    await expect(useCase.execute(validPetInput, "staff-1")).rejects.toThrow(
      NotFoundError,
    );
  });

  it("throws ForbiddenError when shelter is not approved", async () => {
    const shelter = makeShelter({ isApproved: false });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const useCase = new CreatePetUseCase(mockPetRepository(), shelterRepo);
    await expect(useCase.execute(validPetInput, "staff-1")).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("throws ValidationError on short description", async () => {
    const shelter = makeShelter({ isApproved: true });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const useCase = new CreatePetUseCase(mockPetRepository(), shelterRepo);
    await expect(
      useCase.execute({ ...validPetInput, description: "short" }, "staff-1"),
    ).rejects.toThrow(ValidationError);
  });
});

// ─── UpdatePetUseCase ─────────────────────────────────────────────────────────

describe("UpdatePetUseCase", () => {
  it("updates pet for owner", async () => {
    const pet = makePet({ shelterId: "shelter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const useCase = new UpdatePetUseCase(petRepo, shelterRepo);

    const result = await useCase.execute(
      "pet-1",
      { name: "Maximus" },
      { id: "staff-1", role: UserRole.SHELTER_STAFF },
    );

    expect(result.name).toBe("Maximus");
    expect(petRepo.update).toHaveBeenCalledOnce();
  });

  it("allows admin to update any pet", async () => {
    const pet = makePet({ shelterId: "shelter-99" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const shelterRepo = mockShelterRepository();
    const useCase = new UpdatePetUseCase(petRepo, shelterRepo);

    const result = await useCase.execute(
      "pet-1",
      { name: "Admin Updated" },
      { id: "admin-1", role: UserRole.ADMIN },
    );
    expect(result.name).toBe("Admin Updated");
  });

  it("throws ForbiddenError when staff updates another shelter pet", async () => {
    const pet = makePet({ shelterId: "shelter-other" });
    const shelter = makeShelter({ id: "shelter-mine", ownerId: "staff-1" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const useCase = new UpdatePetUseCase(petRepo, shelterRepo);

    await expect(
      useCase.execute(
        "pet-1",
        { name: "X" },
        { id: "staff-1", role: UserRole.SHELTER_STAFF },
      ),
    ).rejects.toThrow(ForbiddenError);
  });

  it("throws NotFoundError for missing pet", async () => {
    const useCase = new UpdatePetUseCase(
      mockPetRepository(),
      mockShelterRepository(),
    );
    await expect(
      useCase.execute(
        "ghost",
        {},
        { id: "staff-1", role: UserRole.SHELTER_STAFF },
      ),
    ).rejects.toThrow(NotFoundError);
  });
});

// ─── DeletePetUseCase ─────────────────────────────────────────────────────────

describe("DeletePetUseCase", () => {
  it("deletes pet with no active applications", async () => {
    const pet = makePet({ shelterId: "shelter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const appRepo = mockApplicationRepository();
    const useCase = new DeletePetUseCase(petRepo, shelterRepo, appRepo);

    await useCase.execute("pet-1", {
      id: "staff-1",
      role: UserRole.SHELTER_STAFF,
    });
    expect(petRepo.delete).toHaveBeenCalledWith("pet-1");
  });

  it("throws BusinessRuleError when active applications exist", async () => {
    const pet = makePet();
    const shelter = makeShelter({ ownerId: "staff-1" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const appRepo = mockApplicationRepository({
      findAll: vi.fn().mockResolvedValue({
        items: [],
        total: 1,
        page: 1,
        pageSize: 1,
        totalPages: 1,
      }),
    });
    const useCase = new DeletePetUseCase(petRepo, shelterRepo, appRepo);

    await expect(
      useCase.execute("pet-1", { id: "staff-1", role: UserRole.SHELTER_STAFF }),
    ).rejects.toThrow(BusinessRuleError);
  });
});

// ─── SearchPetsUseCase ────────────────────────────────────────────────────────

describe("SearchPetsUseCase", () => {
  it("returns paginated pet summaries", async () => {
    const pet = makePet();
    const petRepo = mockPetRepository({
      findAll: vi.fn().mockResolvedValue({
        items: [pet],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      }),
    });
    const useCase = new SearchPetsUseCase(petRepo);

    const result = await useCase.execute({ page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it("defaults status filter to AVAILABLE", async () => {
    const petRepo = mockPetRepository();
    const useCase = new SearchPetsUseCase(petRepo);

    await useCase.execute({});
    expect(petRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ status: "AVAILABLE" }),
      expect.any(Object),
    );
  });

  it("throws ValidationError when minAge > maxAge", async () => {
    const useCase = new SearchPetsUseCase(mockPetRepository());
    await expect(
      useCase.execute({ minAgeMonths: 24, maxAgeMonths: 6 }),
    ).rejects.toThrow(ValidationError);
  });
});

// ─── UploadPetPhotoUseCase ────────────────────────────────────────────────────

describe("UploadPetPhotoUseCase", () => {
  const validInput = {
    buffer: Buffer.from("fake-image"),
    originalName: "photo.jpg",
    mimeType: "image/jpeg",
  };

  it("uploads photo and marks as primary when first photo", async () => {
    const pet = makePet({ shelterId: "shelter-1" });
    const shelter = makeShelter({ id: "shelter-1", ownerId: "staff-1" });
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const shelterRepo = mockShelterRepository({
      findByOwnerId: vi.fn().mockResolvedValue(shelter),
    });
    const storageService = mockStorageService();
    const useCase = new UploadPetPhotoUseCase(
      petRepo,
      shelterRepo,
      storageService,
    );

    const result = await useCase.execute("pet-1", validInput, {
      id: "staff-1",
      role: UserRole.SHELTER_STAFF,
    });

    expect(storageService.upload).toHaveBeenCalledOnce();
    expect(result.photos).toHaveLength(1);
    expect(result.primaryPhotoUrl).toBeTruthy();
  });

  it("throws ValidationError for disallowed MIME type", async () => {
    const pet = makePet();
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const useCase = new UploadPetPhotoUseCase(
      petRepo,
      mockShelterRepository(),
      mockStorageService(),
    );

    await expect(
      useCase.execute(
        "pet-1",
        { ...validInput, mimeType: "application/pdf" },
        { id: "staff-1", role: UserRole.SHELTER_STAFF },
      ),
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError for oversized file", async () => {
    const pet = makePet();
    const petRepo = mockPetRepository({
      findById: vi.fn().mockResolvedValue(pet),
    });
    const useCase = new UploadPetPhotoUseCase(
      petRepo,
      mockShelterRepository(),
      mockStorageService(),
    );

    const bigBuffer = Buffer.alloc(6 * 1024 * 1024); // 6 MB
    await expect(
      useCase.execute(
        "pet-1",
        { ...validInput, buffer: bigBuffer },
        { id: "staff-1", role: UserRole.SHELTER_STAFF },
      ),
    ).rejects.toThrow(ValidationError);
  });
});
