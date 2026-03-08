import "reflect-metadata";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import hpp from "hpp";
import pinoHttp from "pino-http";
import { createContainer } from "./infrastructure/container/container";
import {
  connectDatabase,
  disconnectDatabase,
} from "./infrastructure/database/prisma/client";
import { createEmailWorker } from "./infrastructure/queue/workers/EmailWorker";
import { RedisCache } from "./infrastructure/cache/RedisCache";
import { createAuthRouter } from "./infrastructure/http/routes/auth.routes";
import { createPetRouter } from "./infrastructure/http/routes/pet.routes";
import { createShelterRouter } from "./infrastructure/http/routes/shelter.routes";
import { createApplicationRouter } from "./infrastructure/http/routes/application.routes";
import {
  createAdminRouter,
  createNotificationRouter,
} from "./infrastructure/http/routes/admin.routes";
import { errorHandler } from "./infrastructure/http/middlewares/errorHandler";
import { apiRateLimiter } from "./infrastructure/http/middlewares/rateLimiter.middleware";
import { logger } from "./infrastructure/http/middlewares/logger";

const PORT = Number(process.env.PORT ?? 3000);
const API_PREFIX = "/api/v1";

async function bootstrap(): Promise<void> {
  await connectDatabase();

  const container = createContainer();

  const workerCache = new RedisCache();
  const emailWorker = createEmailWorker(workerCache.getClient());
  logger.info("Email worker started");

  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(",") ?? "*",
      credentials: true,
    }),
  );
  app.use(hpp());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(pinoHttp({ logger }));
  app.use(API_PREFIX, apiRateLimiter);

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  const { authenticate, requireRole } = container;

  app.use(
    `${API_PREFIX}/auth`,
    createAuthRouter(container.authController, authenticate),
  );
  app.use(
    `${API_PREFIX}/pets`,
    createPetRouter(container.petController, authenticate, requireRole),
  );
  app.use(
    `${API_PREFIX}/shelters`,
    createShelterRouter(container.shelterController, authenticate, requireRole),
  );
  app.use(
    `${API_PREFIX}/applications`,
    createApplicationRouter(
      container.applicationController,
      authenticate,
      requireRole,
    ),
  );
  app.use(
    `${API_PREFIX}/notifications`,
    createNotificationRouter(container.notificationController, authenticate),
  );
  app.use(
    `${API_PREFIX}/admin`,
    createAdminRouter(container.adminController, authenticate, requireRole),
  );

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found" },
    });
  });

  app.use(errorHandler);

  const server = app.listen(PORT, () => {
    logger.info(
      { port: PORT, env: process.env.NODE_ENV ?? "development" },
      "PawPath API started",
    );
  });

  async function shutdown(signal: string): Promise<void> {
    logger.info({ signal }, "Shutdown signal received");
    server.close(async () => {
      await emailWorker.close();
      await workerCache.disconnect();
      await container.shutdown();
      await disconnectDatabase();
      logger.info("Graceful shutdown complete");
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  console.error("Fatal error during bootstrap:", err);
  process.exit(1);
});
