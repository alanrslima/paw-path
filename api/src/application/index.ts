// Errors
export * from './errors/AppError';

// DTOs
export * from './dtos/UserDto';
export * from './dtos/PetDto';
export * from './dtos/ApplicationDto';
export * from './dtos/ShelterDto';
export * from './dtos/PaginatedResponseDto';

// Service interfaces
export * from './services/INotificationService';
export * from './services/IStorageService';
export * from './services/ITokenService';
export * from './services/IPasswordService';

// Auth use cases
export * from './use-cases/auth/RegisterUseCase';
export * from './use-cases/auth/LoginUseCase';
export * from './use-cases/auth/RefreshTokenUseCase';

// Pet use cases
export * from './use-cases/pets/CreatePetUseCase';
export * from './use-cases/pets/UpdatePetUseCase';
export * from './use-cases/pets/DeletePetUseCase';
export * from './use-cases/pets/GetPetByIdUseCase';
export * from './use-cases/pets/SearchPetsUseCase';
export * from './use-cases/pets/UploadPetPhotoUseCase';

// Shelter use cases
export * from './use-cases/shelters/CreateShelterUseCase';
export * from './use-cases/shelters/ApproveShelterUseCase';
export * from './use-cases/shelters/GetSheltersUseCase';

// Application (adoption) use cases
export * from './use-cases/applications/SubmitApplicationUseCase';
export * from './use-cases/applications/ReviewApplicationUseCase';
export * from './use-cases/applications/WithdrawApplicationUseCase';
export * from './use-cases/applications/GetApplicationsUseCase';
export * from './use-cases/applications/ScheduleAppointmentUseCase';

// Admin use cases
export * from './use-cases/admin/GetPlatformStatsUseCase';
export * from './use-cases/admin/ManageUserUseCase';
