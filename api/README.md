# 🐾 PawPath API

A production-ready REST API for a pet adoption platform, connecting animal shelters with potential adopters. Built with **TypeScript**, **Node.js**, **Express**, and **Clean Architecture** principles.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database](#database)
- [API Reference](#api-reference)
- [Authentication](#authentication)
- [User Roles & Permissions](#user-roles--permissions)
- [Domain Model](#domain-model)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Background Jobs](#background-jobs)
- [Testing](#testing)
- [Deployment](#deployment)
- [Seed Data](#seed-data)

---

## Overview

PawPath connects animal shelters with potential adopters through a structured workflow:

1. **Shelters** register and get approved by an Admin, then list available pets
2. **Adopters** browse pets, submit applications with a questionnaire
3. **Shelter staff** review applications, schedule meet-and-greet appointments, and approve or reject
4. **Notifications** are sent at every status change — by email and in-app

---

## Tech Stack

| Concern | Technology |
|---|---|
| Runtime | Node.js 20 LTS |
| Language | TypeScript 5 (strict mode) |
| Framework | Express.js |
| ORM | Prisma 5 |
| Database | PostgreSQL 16 |
| Cache / Queue backend | Redis 7 |
| Background jobs | BullMQ |
| Auth | JWT (access + refresh token rotation) |
| Password hashing | bcrypt (10 rounds) |
| Validation | Zod |
| File storage | AWS S3 / MinIO |
| Email | Nodemailer + SendGrid |
| Logging | Pino |
| Testing | Vitest |

---

## Architecture

The codebase follows **Clean Architecture** with a strict dependency rule: outer layers depend on inner layers, never the reverse. The domain layer has zero external dependencies.

```
┌──────────────────────────────────────────────────────────┐
│                 Infrastructure Layer                      │
│  Express · Prisma · Redis · S3 · BullMQ · Nodemailer     │
├──────────────────────────────────────────────────────────┤
│                  Application Layer                        │
│        Use Cases · DTOs · Service Interfaces             │
├──────────────────────────────────────────────────────────┤
│                    Domain Layer                           │
│     Entities · Value Objects · Domain Events             │
│       Repository Interfaces · Business Rules             │
└──────────────────────────────────────────────────────────┘
```

### Domain Layer

Pure TypeScript — no frameworks, no I/O. Contains the core business logic.

- **Entities** — `User`, `Pet`, `Shelter`, `Application` — immutable; all mutations return new instances
- **Value Objects** — `Email` (validated and normalised), `PetStatus` (state machine), `ApplicationStatus` (state machine)
- **Domain Events** — `ApplicationSubmitted`, `ApplicationStatusChanged`, `ShelterApproved`
- **Repository Interfaces** — contracts that the infrastructure layer implements

### Application Layer

Orchestrates use cases by coordinating domain objects and calling service interfaces.

- **Use Cases** — one class per operation (e.g. `SubmitApplicationUseCase`), each validating input with Zod and enforcing business rules
- **DTOs** — shaped output objects returned by use cases, decoupled from domain internals
- **Service Interfaces** — `ITokenService`, `IPasswordService`, `INotificationService`, `IStorageService`
- **Error types** — `NotFoundError`, `ConflictError`, `ValidationError`, `ForbiddenError`, `BusinessRuleError`, etc.

### Infrastructure Layer

Implements every interface defined by the inner layers.

- **Prisma repositories** — concrete implementations of the four repository interfaces
- **Mappers** — pure functions translating Prisma records ↔ domain entities
- **Services** — `JwtTokenService`, `BcryptPasswordService`, `S3StorageService`, `BullMQNotificationService`
- **HTTP** — Express controllers, route files, middlewares
- **Queue** — BullMQ `EmailWorker` processes the email queue asynchronously
- **Container** — manual DI, wires all dependencies at startup

---

## Project Structure

```
pawpath/
├── src/
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── Application.ts
│   │   │   ├── Pet.ts
│   │   │   ├── Shelter.ts
│   │   │   └── User.ts
│   │   ├── value-objects/
│   │   │   ├── ApplicationStatus.ts
│   │   │   ├── Email.ts
│   │   │   └── PetStatus.ts
│   │   ├── events/
│   │   │   ├── ApplicationStatusChanged.ts
│   │   │   ├── ApplicationSubmitted.ts
│   │   │   ├── DomainEvent.ts
│   │   │   └── ShelterApproved.ts
│   │   └── repositories/          ← interfaces only
│   │       ├── IApplicationRepository.ts
│   │       ├── IPetRepository.ts
│   │       ├── IShelterRepository.ts
│   │       └── IUserRepository.ts
│   │
│   ├── application/
│   │   ├── use-cases/
│   │   │   ├── auth/              ← Register, Login, RefreshToken
│   │   │   ├── pets/              ← Create, Update, Delete, Search, GetById, UploadPhoto
│   │   │   ├── shelters/          ← Create, Approve, GetShelters
│   │   │   ├── applications/      ← Submit, Review, Withdraw, GetApplications, ScheduleAppointment
│   │   │   └── admin/             ← GetPlatformStats, ManageUser
│   │   ├── dtos/                  ← UserDto, PetDto, ShelterDto, ApplicationDto, PaginatedResponseDto
│   │   ├── services/              ← ITokenService, IPasswordService, INotificationService, IStorageService
│   │   └── errors/                ← AppError hierarchy
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   │   ├── prisma/            ← schema.prisma, client.ts, seed.ts
│   │   │   ├── mappers/           ← UserMapper, PetMapper, ShelterMapper, ApplicationMapper
│   │   │   └── repositories/      ← PrismaUserRepository, PrismaPetRepository, ...
│   │   ├── services/              ← JwtTokenService, BcryptPasswordService, S3StorageService, BullMQNotificationService
│   │   ├── cache/                 ← RedisCache
│   │   ├── queue/
│   │   │   ├── workers/           ← EmailWorker
│   │   │   └── templates/         ← emailTemplates.ts (Handlebars)
│   │   ├── http/
│   │   │   ├── controllers/       ← AuthController, PetController, ShelterController, ...
│   │   │   ├── routes/            ← auth.routes, pet.routes, shelter.routes, ...
│   │   │   └── middlewares/       ← auth, errorHandler, rateLimiter, logger, response
│   │   └── container/             ← container.ts (DI composition root)
│   │
│   └── main.ts                    ← Express bootstrap, graceful shutdown
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose

### 1. Clone and install

```bash
git clone https://github.com/your-org/pawpath-api.git
cd pawpath-api
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env — at minimum set your JWT secrets
```

Generate strong JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Start infrastructure services

```bash
docker-compose up -d
# Starts: PostgreSQL 16, Redis 7, MinIO (S3-compatible), Mailpit (SMTP)
```

| Service | URL |
|---|---|
| PostgreSQL | `localhost:5432` |
| Redis | `localhost:6379` |
| MinIO console | `http://localhost:9001` |
| Mailpit (email UI) | `http://localhost:8025` |

### 4. Set up the database

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed with sample data
npm run prisma:seed
```

### 5. Start the API

```bash
npm run dev
```

The API will be available at `http://localhost:3000`. Health check: `GET /health`

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development` \| `production` \| `test` |
| `PORT` | No | `3000` | HTTP server port |
| `LOG_LEVEL` | No | `debug` | Pino log level (`debug`, `info`, `warn`, `error`) |
| `CORS_ORIGIN` | No | `*` | Comma-separated allowed origins |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string |
| `REDIS_URL` | **Yes** | — | Redis connection string |
| `JWT_SECRET` | **Yes** | — | Access token signing secret (min 64 chars in prod) |
| `JWT_REFRESH_SECRET` | **Yes** | — | Refresh token signing secret (different from above) |
| `STORAGE_DRIVER` | No | `minio` | `s3` for AWS, `minio` for local dev |
| `AWS_BUCKET_NAME` | **Yes** | — | S3 / MinIO bucket name |
| `AWS_REGION` | No | `us-east-1` | AWS region |
| `MINIO_ENDPOINT` | No | `http://localhost:9000` | MinIO endpoint (dev only) |
| `MINIO_PUBLIC_URL` | No | `http://localhost:9000` | Public base URL for MinIO files |
| `SMTP_HOST` | No | `localhost` | SMTP server host |
| `SMTP_PORT` | No | `1025` | SMTP server port |
| `SMTP_FROM` | No | `noreply@pawpath.app` | From address for emails |
| `SMTP_USER` | No | — | SMTP username (e.g. `apikey` for SendGrid) |
| `SMTP_PASS` | No | — | SMTP password / API key |
| `APP_URL` | No | `https://pawpath.app` | Frontend URL used in email links |

---

## Database

### Schema Overview

```
User ──────────────────< Application
 │                           │
 │                           └──< Appointment
 │
 └──── Shelter ─────────< Pet
                              │
                              ├──< PetPhoto
                              └──< HealthRecord

User ──< Notification
```

### Entities

| Table | Key fields |
|---|---|
| `users` | `id`, `email` (unique), `role`, `isActive` |
| `shelters` | `id`, `ownerId` (unique FK → users), `isApproved` |
| `pets` | `id`, `shelterId`, `status`, `species`, `ageInMonths` |
| `pet_photos` | `id`, `petId`, `url`, `isPrimary` |
| `applications` | `id`, `petId`, `adopterId`, `status`, `answers` (JSON) |
| `appointments` | `id`, `applicationId`, `scheduledAt` |
| `notifications` | `id`, `userId`, `type`, `isRead` |

### Migrations

```bash
# Create a new migration
npx prisma migrate dev --name <migration-name>

# Apply migrations in production
npx prisma migrate deploy

# Reset database (dev only — destroys all data)
npx prisma migrate reset

# Open Prisma Studio (GUI)
npx prisma studio
```

---

## API Reference

**Base URL:** `http://localhost:3000/api/v1`

All responses follow a consistent envelope:

```json
// Success
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "pageSize": 20, "total": 100, "totalPages": 5 }
}

// Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input",
    "details": [{ "field": "email", "message": "Invalid email address" }]
  }
}
```

---

### Auth

| Method | Path | Auth | Rate limit | Description |
|---|---|---|---|---|
| `POST` | `/auth/register` | Public | 3/min | Register a new user |
| `POST` | `/auth/login` | Public | 5/min | Login and receive tokens |
| `POST` | `/auth/refresh` | Public | 10/min | Rotate access + refresh tokens |
| `POST` | `/auth/logout` | Bearer | — | Revoke refresh token |
| `GET` | `/auth/me` | Bearer | — | Get current user info |

#### Register

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "alice@example.com",
  "password": "Password1",
  "name": "Alice Johnson",
  "phone": "555-0100"
}
```

Password requirements: minimum 8 characters, at least one uppercase letter, at least one number.

**Response `201`:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "alice@example.com",
      "name": "Alice Johnson",
      "role": "ADOPTER",
      "isActive": true,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJ...",
      "refreshToken": "eyJ...",
      "expiresIn": 900
    }
  }
}
```

#### Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "alice@example.com",
  "password": "Password1"
}
```

#### Refresh Token

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJ..."
}
```

Each refresh issues a **new access token and a new refresh token** (rotation). The old refresh token is invalidated immediately.

---

### Pets

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/pets` | Public | Search/list pets (paginated) |
| `GET` | `/pets/:id` | Public | Get pet details |
| `POST` | `/pets` | Shelter Staff, Admin | Create a new pet listing |
| `PUT` | `/pets/:id` | Shelter Staff (own), Admin | Update pet details |
| `DELETE` | `/pets/:id` | Shelter Staff (own), Admin | Delete pet listing |
| `POST` | `/pets/:id/photos` | Shelter Staff (own), Admin | Upload a pet photo |

#### Search Pets

```http
GET /api/v1/pets?species=DOG&size=LARGE&city=Springfield&page=1&pageSize=20
```

**Query Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `species` | `DOG \| CAT \| BIRD \| RABBIT \| OTHER` | Filter by species |
| `breed` | string | Partial match on breed |
| `gender` | `MALE \| FEMALE` | Filter by gender |
| `size` | `SMALL \| MEDIUM \| LARGE \| EXTRA_LARGE` | Filter by size |
| `minAgeMonths` | number | Minimum age in months |
| `maxAgeMonths` | number | Maximum age in months |
| `city` | string | Partial match on shelter city |
| `status` | `AVAILABLE \| ON_HOLD \| ADOPTED` | Default: `AVAILABLE` |
| `shelterId` | UUID | Filter by shelter |
| `page` | number | Default: `1` |
| `pageSize` | number | Default: `20`, max: `100` |

#### Create Pet

```http
POST /api/v1/pets
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Buddy",
  "species": "DOG",
  "breed": "Labrador Retriever",
  "ageInMonths": 24,
  "gender": "MALE",
  "size": "LARGE",
  "color": "Golden",
  "description": "A playful and gentle Lab who loves fetch and belly rubs.",
  "temperament": ["playful", "gentle", "friendly"],
  "isSterilized": true,
  "isVaccinated": true,
  "isMicrochipped": true
}
```

The pet is automatically associated with the authenticated user's shelter.

#### Upload Photo

```http
POST /api/v1/pets/:id/photos
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <image file>
isPrimary: true
```

- Accepted types: `image/jpeg`, `image/png`, `image/webp`
- Maximum size: **5 MB**
- Rate limit: 20 uploads/minute

---

### Shelters

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/shelters` | Public | List approved shelters |
| `GET` | `/shelters/:id` | Public | Get shelter profile |
| `POST` | `/shelters` | Shelter Staff | Register a new shelter |
| `PATCH` | `/shelters/:id/approve` | Admin | Approve a pending shelter |

#### List Shelters

```http
GET /api/v1/shelters?city=Springfield&state=IL&page=1
```

Public listing returns only approved shelters by default. Admins can pass `isApproved=false` to see pending shelters.

#### Register Shelter

```http
POST /api/v1/shelters
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Happy Paws Rescue",
  "description": "A loving no-kill shelter.",
  "address": {
    "street": "123 Bark Avenue",
    "city": "Springfield",
    "state": "IL",
    "zipCode": "62701"
  },
  "phone": "555-0100",
  "email": "info@happypaws.org",
  "website": "https://happypaws.org"
}
```

Shelters start with `isApproved: false` and must be approved by an Admin before listing pets. One shelter per staff user.

---

### Applications

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/applications` | Bearer | List applications (scoped by role) |
| `GET` | `/applications/:id` | Bearer | Get application details |
| `POST` | `/applications` | Adopter | Submit an adoption application |
| `PATCH` | `/applications/:id/withdraw` | Adopter | Withdraw own application |
| `PATCH` | `/applications/:id/status` | Shelter Staff, Admin | Review application (change status) |
| `POST` | `/applications/:id/appointments` | Shelter Staff, Admin | Schedule a meet & greet |

The `GET /applications` endpoint is **role-scoped**: adopters see only their own applications, shelter staff see only applications for their pets, and admins see all.

#### Submit Application

```http
POST /api/v1/applications
Authorization: Bearer <token>
Content-Type: application/json

{
  "petId": "uuid-of-pet",
  "answers": {
    "hasOwnedPetsBefore": true,
    "currentPets": "One cat",
    "housingType": "house",
    "hasYard": true,
    "hoursAlonePerDay": 4,
    "hasChildren": false,
    "reasonForAdoption": "I have always loved dogs and have a large yard with plenty of space.",
    "agreedToHomeVisit": true
  }
}
```

Business rules enforced:
- The pet must have status `AVAILABLE`
- The adopter must not already have an active (non-terminal) application for the same pet
- Re-application is allowed after a `WITHDRAWN`, `REJECTED`, or `APPROVED` application

#### Review Application

```http
PATCH /api/v1/applications/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "APPROVED",
  "notes": "Excellent application, great match for Buddy."
}
```

Valid status values for this endpoint: `UNDER_REVIEW`, `APPROVED`, `REJECTED`. When an application is `APPROVED`, the pet's status is automatically set to `ON_HOLD`.

#### Schedule Appointment

```http
POST /api/v1/applications/:id/appointments
Authorization: Bearer <token>
Content-Type: application/json

{
  "scheduledAt": "2026-03-20T14:00:00.000Z",
  "notes": "Please bring a photo ID."
}
```

The `scheduledAt` value must be in the future.

---

### Notifications

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/notifications` | Bearer | List notifications for current user |
| `PATCH` | `/notifications/:id/read` | Bearer | Mark a notification as read |
| `PATCH` | `/notifications/read-all` | Bearer | Mark all notifications as read |

#### List Notifications

```http
GET /api/v1/notifications?unreadOnly=true&page=1&pageSize=20
```

Response includes an `unreadCount` field in `meta`.

---

### Admin

All admin endpoints require the `ADMIN` role.

| Method | Path | Description |
|---|---|---|
| `GET` | `/admin/stats` | Platform-wide statistics |
| `GET` | `/admin/users` | List all users (filterable by role, isActive) |
| `PATCH` | `/admin/users/:id/role` | Change a user's role |
| `PATCH` | `/admin/users/:id/deactivate` | Deactivate a user account |

#### Platform Stats

```http
GET /api/v1/admin/stats
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "users": { "total": 150, "active": 142 },
    "pets": { "total": 87, "available": 64, "onHold": 8, "adopted": 15 },
    "applications": {
      "total": 203,
      "pending": 12,
      "underReview": 7,
      "approved": 95,
      "rejected": 61,
      "withdrawn": 28
    },
    "shelters": { "total": 12, "approved": 10, "pending": 2 }
  }
}
```

---

## Authentication

The API uses a **JWT dual-token strategy**:

- **Access token** — short-lived (15 minutes), sent as `Authorization: Bearer <token>` on every request
- **Refresh token** — long-lived (7 days), stored server-side in Redis; used only to issue a new access token

### Token Rotation

Every call to `POST /auth/refresh` issues a brand-new access token **and** a brand-new refresh token. The previous refresh token is revoked immediately. Attempting to reuse an old refresh token returns `401 Unauthorized` — this prevents replay attacks.

### Logout

`POST /auth/logout` deletes the stored refresh token from Redis. Existing access tokens remain valid until they expire (max 15 minutes). For immediate revocation in high-security contexts, add a Redis blocklist for access tokens.

---

## User Roles & Permissions

| Action | Guest | Adopter | Shelter Staff | Admin |
|---|:---:|:---:|:---:|:---:|
| Browse pets | ✅ | ✅ | ✅ | ✅ |
| View pet details | ✅ | ✅ | ✅ | ✅ |
| View shelter profiles | ✅ | ✅ | ✅ | ✅ |
| Submit adoption application | — | ✅ | — | — |
| Withdraw own application | — | ✅ | — | — |
| View own applications | — | ✅ | — | — |
| Create pet listing | — | — | ✅ (own shelter) | ✅ |
| Update / delete pet | — | — | ✅ (own shelter) | ✅ |
| Upload pet photos | — | — | ✅ (own shelter) | ✅ |
| Register shelter | — | — | ✅ | — |
| Review applications | — | — | ✅ (own shelter) | ✅ |
| Schedule appointments | — | — | ✅ (own shelter) | ✅ |
| Approve shelters | — | — | — | ✅ |
| Manage users | — | — | — | ✅ |
| View platform stats | — | — | — | ✅ |

---

## Domain Model

### Pet Status Machine

A pet's status follows strict allowed transitions enforced at the domain layer:

```
AVAILABLE ──► ON_HOLD ──► ADOPTED
             │
             └──► AVAILABLE  (if application is withdrawn/rejected)
```

- `AVAILABLE` → `ON_HOLD` — when an application is approved
- `ON_HOLD` → `ADOPTED` — when the adoption is finalised
- `ON_HOLD` → `AVAILABLE` — when the approved application is withdrawn
- No transitions out of `ADOPTED`

### Application Status Machine

```
PENDING ──► UNDER_REVIEW ──► APPROVED
   │               │
   │               └──────► REJECTED
   │
   └──► WITHDRAWN  (adopter can withdraw from PENDING or UNDER_REVIEW)
```

`APPROVED`, `REJECTED`, and `WITHDRAWN` are **terminal states** — no further transitions are allowed.

### Business Rules Summary

- A shelter must be **approved by an Admin** before it can list pets
- Each `SHELTER_STAFF` user can own **only one shelter**
- An adopter cannot submit a second **active** application for the same pet
- Adopters **can re-apply** after a terminal (withdrawn/rejected/approved) application
- A pet **cannot be deleted** if it has pending or under-review applications
- An appointment `scheduledAt` must be **in the future**
- Admins **cannot change or deactivate their own account** via the admin endpoints

---

## Error Handling

All errors follow the standard envelope with a machine-readable `code`:

| HTTP Status | Code | Cause |
|---|---|---|
| `400` | `BUSINESS_RULE_VIOLATION` | Business rule broken (e.g. applying for an unavailable pet) |
| `401` | `UNAUTHORIZED` | Missing, invalid, or expired token |
| `403` | `FORBIDDEN` | Authenticated but insufficient role/ownership |
| `404` | `NOT_FOUND` | Resource does not exist |
| `409` | `CONFLICT` | Duplicate resource (e.g. email already registered) |
| `422` | `VALIDATION_ERROR` | Invalid input; includes a `details` array with per-field messages |
| `429` | `RATE_LIMITED` | Too many requests |
| `500` | `INTERNAL_ERROR` | Unexpected server error |

**Example validation error:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid pet data",
    "details": [
      { "field": "ageInMonths", "message": "Number must be greater than or equal to 0" },
      { "field": "description", "message": "String must contain at least 10 character(s)" }
    ]
  }
}
```

---

## Rate Limiting

| Endpoint | Limit |
|---|---|
| `POST /auth/register` | 3 requests / minute |
| `POST /auth/login` | 5 requests / minute |
| `POST /auth/refresh` | 10 requests / minute |
| `POST /pets/:id/photos` | 20 requests / minute |
| All other API endpoints | 120 requests / minute |

Rate limit headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`) are included in every response per the [IETF standard](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers).

---

## Background Jobs

Email delivery is handled asynchronously via **BullMQ** backed by Redis. This keeps HTTP response times low and enables automatic retries on transient SMTP failures.

### Email Queue

Queue name: `email`

Each job is retried up to **3 times** with exponential backoff (2s, 4s, 8s). Failed jobs are retained for inspection; completed jobs are kept for the last 100.

### Email Templates

Four Handlebars HTML templates are compiled at startup:

| Template | Trigger |
|---|---|
| `application-submitted-shelter` | Sent to shelter staff when a new application arrives |
| `application-status-changed` | Sent to adopter when application status changes |
| `shelter-approved` | Sent to shelter owner when Admin approves their shelter |
| `appointment-scheduled` | Sent to adopter when a meet & greet is scheduled |

During development, all emails are captured by **Mailpit** at `http://localhost:8025` — no real emails are sent.

---

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test -- --watch

# Run with coverage
npm run test -- --coverage
```

### Test Structure

The test suite covers the domain and application layers with unit tests. Infrastructure is not tested with real databases — repositories are mocked at the interface boundary.

```
src/
├── domain/__tests__/
│   └── domain.spec.ts              ← 40+ assertions on entities and value objects
└── application/__tests__/
    ├── helpers.ts                  ← Shared mock factories
    └── use-cases/
        ├── auth/auth.spec.ts       ← Register, Login, RefreshToken
        ├── pets/pets.spec.ts       ← Create, Update, Delete, Search, UploadPhoto
        ├── applications/           ← Submit, Review, Withdraw, GetApplications
        └── shelters/shelters.spec.ts ← Create, Approve, GetShelters
```

### What is tested

- Happy path for every use case
- Every business rule failure (wrong status, duplicate application, inactive user, etc.)
- Domain state machine transitions and invalid transition guards
- Role-scoped data access (adopter sees own, shelter sees own, admin sees all)
- Notification dispatch (email + in-app) is verified via mock call assertions
- Token replay protection in `RefreshTokenUseCase`

---

## Deployment

### Docker (recommended)

**API Dockerfile** (multi-stage):
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

FROM node:20-alpine AS production
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
USER appuser
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Generate strong, unique `JWT_SECRET` and `JWT_REFRESH_SECRET` (64+ random bytes each)
- [ ] Use a managed PostgreSQL service (e.g. AWS RDS, Supabase)
- [ ] Use a managed Redis service (e.g. Upstash, AWS ElastiCache)
- [ ] Configure real AWS S3 bucket with `STORAGE_DRIVER=s3`
- [ ] Configure SendGrid or another SMTP provider
- [ ] Enable HTTPS (TLS termination at load balancer or Nginx)
- [ ] Set `CORS_ORIGIN` to your frontend domain(s) only
- [ ] Run `npx prisma migrate deploy` (not `dev`) in production
- [ ] Set up database backups

### Deployment Targets

| Stage | Recommended |
|---|---|
| Development | Docker Compose (all services local) |
| Staging | Single VPS (Hetzner / DigitalOcean) with Docker Compose |
| Production | Railway / Fly.io (API) + Vercel (frontend) + RDS + Upstash |

---

## Seed Data

Running `npm run prisma:seed` populates the database with:

**Users** — all use password `Password1!`

| Email | Role |
|---|---|
| `admin@pawpath.app` | ADMIN |
| `staff@happypaws.org` | SHELTER_STAFF (Happy Paws Rescue) |
| `staff@cityrescue.org` | SHELTER_STAFF (City Animal Rescue) |
| `alice@example.com` | ADOPTER |
| `bob@example.com` | ADOPTER |

**Shelters**
- Happy Paws Rescue — Springfield, IL (approved)
- City Animal Rescue — Chicago, IL (approved)

**Pets**
- Buddy — Labrador Retriever, 2 years, Male (Happy Paws)
- Luna — Domestic Shorthair cat, 18 months, Female (Happy Paws)
- Rocky — German Shepherd, 3 years, Male (City Rescue)
- Daisy — Holland Lop rabbit, 8 months, Female (City Rescue)
- Milo — Maine Coon cat, 1 year, Male (Happy Paws)

---

## Contributing

```
main          ← production-ready
develop       ← integration branch
feature/*     ← feature branches
fix/*         ← bug fixes
```

**Commit format** (Conventional Commits):
```
feat(pets): add breed filter to SearchPetsUseCase
fix(auth): handle expired refresh token edge case
test(applications): add tests for ScheduleAppointmentUseCase
chore: upgrade Prisma to 5.11
```

**Definition of Done:**
- [ ] Code passes TypeScript strict-mode checks (`npm run typecheck`)
- [ ] Lint passes (`npm run lint`)
- [ ] Unit tests written and passing
- [ ] PR reviewed and approved
- [ ] Branch merged to `develop`

---

*PawPath API — Built with Clean Architecture · TypeScript · Node.js*
