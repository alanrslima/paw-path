import { describe, it, expect, vi } from "vitest";
import { RegisterUseCase } from "@application/use-cases/auth/RegisterUseCase";
import { LoginUseCase } from "@application/use-cases/auth/LoginUseCase";
import { RefreshTokenUseCase } from "@application/use-cases/auth/RefreshTokenUseCase";
import { UserRole } from "@domain/entities/User";
import {
  ConflictError,
  UnauthorizedError,
  ValidationError,
} from "@application/errors/AppError";
import {
  makeUser,
  mockUserRepository,
  mockPasswordService,
  mockTokenService,
} from "../../helpers";

// ─── RegisterUseCase ─────────────────────────────────────────────────────────

describe("RegisterUseCase", () => {
  const validInput = {
    email: "new@example.com",
    password: "Password1",
    name: "New User",
  };

  it("creates user and returns tokens on success", async () => {
    const userRepo = mockUserRepository({
      existsByEmail: vi.fn().mockResolvedValue(false),
    });
    const useCase = new RegisterUseCase(
      userRepo,
      mockPasswordService(),
      mockTokenService(),
    );

    const result = await useCase.execute(validInput);

    expect(result.user.email).toBe("new@example.com");
    expect(result.tokens.accessToken).toBe("access-token");
    expect(result.tokens.refreshToken).toBe("refresh-token");
    expect(userRepo.save).toHaveBeenCalledOnce();
  });

  it("assigns ADOPTER role by default", async () => {
    const userRepo = mockUserRepository({
      existsByEmail: vi.fn().mockResolvedValue(false),
    });
    const useCase = new RegisterUseCase(
      userRepo,
      mockPasswordService(),
      mockTokenService(),
    );

    const result = await useCase.execute(validInput);
    expect(result.user.role).toBe(UserRole.ADOPTER);
  });

  it("throws ConflictError when email already taken", async () => {
    const userRepo = mockUserRepository({
      existsByEmail: vi.fn().mockResolvedValue(true),
    });
    const useCase = new RegisterUseCase(
      userRepo,
      mockPasswordService(),
      mockTokenService(),
    );

    await expect(useCase.execute(validInput)).rejects.toThrow(ConflictError);
  });

  it("throws ValidationError on weak password", async () => {
    const useCase = new RegisterUseCase(
      mockUserRepository(),
      mockPasswordService(),
      mockTokenService(),
    );
    await expect(
      useCase.execute({ ...validInput, password: "short" }),
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid email", async () => {
    const useCase = new RegisterUseCase(
      mockUserRepository(),
      mockPasswordService(),
      mockTokenService(),
    );
    await expect(
      useCase.execute({ ...validInput, email: "not-an-email" }),
    ).rejects.toThrow(ValidationError);
  });

  it("hashes password before saving", async () => {
    const passwordService = mockPasswordService({
      hash: vi.fn().mockResolvedValue("$2b$hashed"),
    });
    const userRepo = mockUserRepository({
      existsByEmail: vi.fn().mockResolvedValue(false),
    });
    const useCase = new RegisterUseCase(
      userRepo,
      passwordService,
      mockTokenService(),
    );

    await useCase.execute(validInput);
    expect(passwordService.hash).toHaveBeenCalledWith("Password1");
  });
});

// ─── LoginUseCase ─────────────────────────────────────────────────────────────

describe("LoginUseCase", () => {
  const validInput = { email: "user@example.com", password: "Password1" };

  it("returns tokens on valid credentials", async () => {
    const user = makeUser({ email: "user@example.com" });
    const userRepo = mockUserRepository({
      findByEmail: vi.fn().mockResolvedValue(user),
    });
    const passwordService = mockPasswordService({
      compare: vi.fn().mockResolvedValue(true),
    });
    const useCase = new LoginUseCase(
      userRepo,
      passwordService,
      mockTokenService(),
    );

    const result = await useCase.execute(validInput);
    expect(result.tokens.accessToken).toBe("access-token");
    expect(result.user.email).toBe("user@example.com");
  });

  it("throws UnauthorizedError when user not found", async () => {
    const userRepo = mockUserRepository({
      findByEmail: vi.fn().mockResolvedValue(null),
    });
    const useCase = new LoginUseCase(
      userRepo,
      mockPasswordService(),
      mockTokenService(),
    );
    await expect(useCase.execute(validInput)).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("throws UnauthorizedError on wrong password", async () => {
    const user = makeUser();
    const userRepo = mockUserRepository({
      findByEmail: vi.fn().mockResolvedValue(user),
    });
    const passwordService = mockPasswordService({
      compare: vi.fn().mockResolvedValue(false),
    });
    const useCase = new LoginUseCase(
      userRepo,
      passwordService,
      mockTokenService(),
    );
    await expect(useCase.execute(validInput)).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("throws UnauthorizedError for inactive user", async () => {
    const user = makeUser().deactivate();
    const userRepo = mockUserRepository({
      findByEmail: vi.fn().mockResolvedValue(user),
    });
    const useCase = new LoginUseCase(
      userRepo,
      mockPasswordService(),
      mockTokenService(),
    );
    await expect(useCase.execute(validInput)).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("uses vague error message for unknown email (no enumeration)", async () => {
    const userRepo = mockUserRepository({
      findByEmail: vi.fn().mockResolvedValue(null),
    });
    const useCase = new LoginUseCase(
      userRepo,
      mockPasswordService(),
      mockTokenService(),
    );
    const error = await useCase.execute(validInput).catch((e) => e);
    expect(error.message).toBe("Invalid email or password");
  });
});

// ─── RefreshTokenUseCase ──────────────────────────────────────────────────────

describe("RefreshTokenUseCase", () => {
  it("rotates tokens on valid refresh token", async () => {
    const user = makeUser();
    const userRepo = mockUserRepository({
      findById: vi.fn().mockResolvedValue(user),
    });
    const tokenService = mockTokenService({
      verifyRefreshToken: vi.fn().mockReturnValue({
        userId: "user-1",
        email: "u@e.com",
        role: UserRole.ADOPTER,
      }),
      getStoredRefreshToken: vi.fn().mockResolvedValue("old-refresh"),
    });

    const useCase = new RefreshTokenUseCase(userRepo, tokenService);
    const result = await useCase.execute({ refreshToken: "old-refresh" });

    expect(result.accessToken).toBe("access-token");
    expect(tokenService.storeRefreshToken).toHaveBeenCalledOnce();
  });

  it("throws UnauthorizedError when token signature invalid", async () => {
    const tokenService = mockTokenService({
      verifyRefreshToken: vi.fn().mockImplementation(() => {
        throw new Error("invalid");
      }),
    });
    const useCase = new RefreshTokenUseCase(mockUserRepository(), tokenService);
    await expect(useCase.execute({ refreshToken: "bad" })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("throws UnauthorizedError when token not in store (replay)", async () => {
    const tokenService = mockTokenService({
      verifyRefreshToken: vi.fn().mockReturnValue({
        userId: "user-1",
        email: "u@e.com",
        role: UserRole.ADOPTER,
      }),
      getStoredRefreshToken: vi.fn().mockResolvedValue("different-token"),
    });
    const useCase = new RefreshTokenUseCase(mockUserRepository(), tokenService);
    await expect(useCase.execute({ refreshToken: "my-token" })).rejects.toThrow(
      UnauthorizedError,
    );
  });
});
