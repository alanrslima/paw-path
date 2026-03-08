import { Queue } from 'bullmq';
import { prisma } from '../database/prisma/client';
import { RedisCache } from '../cache/RedisCache';

// Repositories
import { PrismaUserRepository } from '../database/repositories/PrismaUserRepository';
import { PrismaPetRepository } from '../database/repositories/PrismaPetRepository';
import { PrismaApplicationRepository } from '../database/repositories/PrismaApplicationRepository';
import { PrismaShelterRepository } from '../database/repositories/PrismaShelterRepository';

// Services
import { JwtTokenService } from '../services/JwtTokenService';
import { BcryptPasswordService } from '../services/BcryptPasswordService';
import { BullMQNotificationService } from '../services/BullMQNotificationService';
import { createStorageService } from '../services/S3StorageService';

// Auth use cases
import { RegisterUseCase } from '../../application/use-cases/auth/RegisterUseCase';
import { LoginUseCase } from '../../application/use-cases/auth/LoginUseCase';
import { RefreshTokenUseCase } from '../../application/use-cases/auth/RefreshTokenUseCase';

// Pet use cases
import { CreatePetUseCase } from '../../application/use-cases/pets/CreatePetUseCase';
import { UpdatePetUseCase } from '../../application/use-cases/pets/UpdatePetUseCase';
import { DeletePetUseCase } from '../../application/use-cases/pets/DeletePetUseCase';
import { GetPetByIdUseCase } from '../../application/use-cases/pets/GetPetByIdUseCase';
import { SearchPetsUseCase } from '../../application/use-cases/pets/SearchPetsUseCase';
import { UploadPetPhotoUseCase } from '../../application/use-cases/pets/UploadPetPhotoUseCase';

// Shelter use cases
import { CreateShelterUseCase } from '../../application/use-cases/shelters/CreateShelterUseCase';
import { ApproveShelterUseCase } from '../../application/use-cases/shelters/ApproveShelterUseCase';
import { GetSheltersUseCase } from '../../application/use-cases/shelters/GetSheltersUseCase';

// Application use cases
import { SubmitApplicationUseCase } from '../../application/use-cases/applications/SubmitApplicationUseCase';
import { ReviewApplicationUseCase } from '../../application/use-cases/applications/ReviewApplicationUseCase';
import { WithdrawApplicationUseCase } from '../../application/use-cases/applications/WithdrawApplicationUseCase';
import { GetApplicationsUseCase } from '../../application/use-cases/applications/GetApplicationsUseCase';
import { ScheduleAppointmentUseCase } from '../../application/use-cases/applications/ScheduleAppointmentUseCase';

// Admin use cases
import { GetPlatformStatsUseCase } from '../../application/use-cases/admin/GetPlatformStatsUseCase';
import { ManageUserUseCase } from '../../application/use-cases/admin/ManageUserUseCase';

// Controllers
import { AuthController } from '../http/controllers/AuthController';
import { PetController } from '../http/controllers/PetController';
import { ShelterController } from '../http/controllers/ShelterController';
import { ApplicationController } from '../http/controllers/ApplicationController';
import { AdminController } from '../http/controllers/AdminController';
import { NotificationController } from '../http/controllers/NotificationController';

// Middleware factories
import { createAuthMiddleware, requireRole } from '../http/middlewares/auth.middleware';

// Queue constants
import { EMAIL_QUEUE_NAME } from '../queue/workers/EmailWorker';

export interface AppContainer {
  // Middleware
  authenticate: ReturnType<typeof createAuthMiddleware>;
  requireRole: typeof requireRole;

  // Controllers
  authController: AuthController;
  petController: PetController;
  shelterController: ShelterController;
  applicationController: ApplicationController;
  adminController: AdminController;
  notificationController: NotificationController;

  // Teardown
  shutdown(): Promise<void>;
}

export function createContainer(): AppContainer {
  // ── Infrastructure ──────────────────────────────────────────────────────────
  const cache = new RedisCache();
  const redisClient = cache.getClient();

  const emailQueue = new Queue(EMAIL_QUEUE_NAME, { connection: redisClient });

  // ── Repositories ────────────────────────────────────────────────────────────
  const userRepository = new PrismaUserRepository(prisma);
  const petRepository = new PrismaPetRepository(prisma);
  const applicationRepository = new PrismaApplicationRepository(prisma);
  const shelterRepository = new PrismaShelterRepository(prisma);

  // ── Services ────────────────────────────────────────────────────────────────
  const tokenService = new JwtTokenService(cache);
  const passwordService = new BcryptPasswordService();
  const notificationService = new BullMQNotificationService(emailQueue, prisma);
  const storageService = createStorageService();

  // ── Auth use cases ──────────────────────────────────────────────────────────
  const registerUseCase = new RegisterUseCase(userRepository, passwordService, tokenService);
  const loginUseCase = new LoginUseCase(userRepository, passwordService, tokenService);
  const refreshTokenUseCase = new RefreshTokenUseCase(userRepository, tokenService);

  // ── Pet use cases ────────────────────────────────────────────────────────────
  const createPetUseCase = new CreatePetUseCase(petRepository, shelterRepository);
  const updatePetUseCase = new UpdatePetUseCase(petRepository, shelterRepository);
  const deletePetUseCase = new DeletePetUseCase(petRepository, shelterRepository, applicationRepository);
  const getPetByIdUseCase = new GetPetByIdUseCase(petRepository);
  const searchPetsUseCase = new SearchPetsUseCase(petRepository);
  const uploadPetPhotoUseCase = new UploadPetPhotoUseCase(petRepository, shelterRepository, storageService);

  // ── Shelter use cases ────────────────────────────────────────────────────────
  const createShelterUseCase = new CreateShelterUseCase(shelterRepository);
  const approveShelterUseCase = new ApproveShelterUseCase(shelterRepository, userRepository, notificationService);
  const getSheltersUseCase = new GetSheltersUseCase(shelterRepository);

  // ── Application use cases ────────────────────────────────────────────────────
  const submitApplicationUseCase = new SubmitApplicationUseCase(
    applicationRepository, petRepository, userRepository, shelterRepository, notificationService,
  );
  const reviewApplicationUseCase = new ReviewApplicationUseCase(
    applicationRepository, petRepository, userRepository, shelterRepository, notificationService,
  );
  const withdrawApplicationUseCase = new WithdrawApplicationUseCase(
    applicationRepository, petRepository, notificationService,
  );
  const getApplicationsUseCase = new GetApplicationsUseCase(applicationRepository, shelterRepository);
  const scheduleAppointmentUseCase = new ScheduleAppointmentUseCase(
    applicationRepository, petRepository, shelterRepository, userRepository, notificationService,
  );

  // ── Admin use cases ──────────────────────────────────────────────────────────
  const getPlatformStatsUseCase = new GetPlatformStatsUseCase(
    userRepository, petRepository, applicationRepository, shelterRepository,
  );
  const manageUserUseCase = new ManageUserUseCase(userRepository);

  // ── Middleware ───────────────────────────────────────────────────────────────
  const authenticate = createAuthMiddleware(tokenService);

  // ── Controllers ──────────────────────────────────────────────────────────────
  const authController = new AuthController(
    registerUseCase, loginUseCase, refreshTokenUseCase, tokenService,
  );

  const petController = new PetController(
    createPetUseCase, updatePetUseCase, deletePetUseCase,
    getPetByIdUseCase, searchPetsUseCase, uploadPetPhotoUseCase,
  );

  const shelterController = new ShelterController(
    createShelterUseCase, approveShelterUseCase, getSheltersUseCase, shelterRepository,
  );

  const applicationController = new ApplicationController(
    submitApplicationUseCase, reviewApplicationUseCase, withdrawApplicationUseCase,
    getApplicationsUseCase, scheduleAppointmentUseCase, applicationRepository,
  );

  const adminController = new AdminController(getPlatformStatsUseCase, manageUserUseCase);
  const notificationController = new NotificationController(prisma);

  return {
    authenticate,
    requireRole,
    authController,
    petController,
    shelterController,
    applicationController,
    adminController,
    notificationController,
    async shutdown() {
      await emailQueue.close();
      await cache.disconnect();
    },
  };
}
