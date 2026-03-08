// Database
export { prisma, connectDatabase, disconnectDatabase } from './database/prisma/client';
export { PrismaUserRepository } from './database/repositories/PrismaUserRepository';
export { PrismaPetRepository } from './database/repositories/PrismaPetRepository';
export { PrismaApplicationRepository } from './database/repositories/PrismaApplicationRepository';
export { PrismaShelterRepository } from './database/repositories/PrismaShelterRepository';

// Mappers
export { prismaUserToDomain, domainUserToPrisma } from './database/mappers/UserMapper';
export { prismaPetToDomain, domainPetToPrismaData } from './database/mappers/PetMapper';
export { prismaShelterToDomain, domainShelterToPrisma } from './database/mappers/ShelterMapper';
export { prismaApplicationToDomain, domainApplicationToPrismaData } from './database/mappers/ApplicationMapper';

// Services
export { JwtTokenService } from './services/JwtTokenService';
export { BcryptPasswordService } from './services/BcryptPasswordService';
export { S3StorageService, createStorageService } from './services/S3StorageService';
export { BullMQNotificationService } from './services/BullMQNotificationService';

// Cache
export { RedisCache } from './cache/RedisCache';

// Queue
export { createEmailWorker, EMAIL_QUEUE_NAME } from './queue/workers/EmailWorker';

// Container
export { createContainer } from './container/container';
export type { AppContainer } from './container/container';

// HTTP
export { createAuthMiddleware, requireRole } from './http/middlewares/auth.middleware';
export { errorHandler } from './http/middlewares/errorHandler';
export { logger } from './http/middlewares/logger';
