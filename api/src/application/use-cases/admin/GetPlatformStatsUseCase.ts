import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { PetStatusValue } from '../../../domain/value-objects/PetStatus';
import { ApplicationStatusValue } from '../../../domain/value-objects/ApplicationStatus';

export interface PlatformStatsDto {
  users: {
    total: number;
    active: number;
  };
  pets: {
    total: number;
    available: number;
    onHold: number;
    adopted: number;
  };
  applications: {
    total: number;
    pending: number;
    underReview: number;
    approved: number;
    rejected: number;
    withdrawn: number;
  };
  shelters: {
    total: number;
    approved: number;
    pending: number;
  };
}

export class GetPlatformStatsUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly petRepository: IPetRepository,
    private readonly applicationRepository: IApplicationRepository,
    private readonly shelterRepository: IShelterRepository,
  ) {}

  async execute(): Promise<PlatformStatsDto> {
    const [
      allUsers,
      activeUsers,
      availablePets,
      onHoldPets,
      adoptedPets,
      pendingApps,
      underReviewApps,
      approvedApps,
      rejectedApps,
      withdrawnApps,
      approvedShelters,
      pendingShelters,
    ] = await Promise.all([
      this.userRepository.findAll(),
      this.userRepository.findAll({ isActive: true }),
      this.petRepository.findAll({ status: PetStatusValue.AVAILABLE }, { page: 1, pageSize: 1 }),
      this.petRepository.findAll({ status: PetStatusValue.ON_HOLD }, { page: 1, pageSize: 1 }),
      this.petRepository.findAll({ status: PetStatusValue.ADOPTED }, { page: 1, pageSize: 1 }),
      this.applicationRepository.findAll({ status: ApplicationStatusValue.PENDING }, { page: 1, pageSize: 1 }),
      this.applicationRepository.findAll({ status: ApplicationStatusValue.UNDER_REVIEW }, { page: 1, pageSize: 1 }),
      this.applicationRepository.findAll({ status: ApplicationStatusValue.APPROVED }, { page: 1, pageSize: 1 }),
      this.applicationRepository.findAll({ status: ApplicationStatusValue.REJECTED }, { page: 1, pageSize: 1 }),
      this.applicationRepository.findAll({ status: ApplicationStatusValue.WITHDRAWN }, { page: 1, pageSize: 1 }),
      this.shelterRepository.findAll({ isApproved: true }, { page: 1, pageSize: 1 }),
      this.shelterRepository.findAll({ isApproved: false }, { page: 1, pageSize: 1 }),
    ]);

    const totalPets = availablePets.total + onHoldPets.total + adoptedPets.total;
    const totalApps =
      pendingApps.total + underReviewApps.total + approvedApps.total +
      rejectedApps.total + withdrawnApps.total;

    return {
      users: {
        total: allUsers.length,
        active: activeUsers.length,
      },
      pets: {
        total: totalPets,
        available: availablePets.total,
        onHold: onHoldPets.total,
        adopted: adoptedPets.total,
      },
      applications: {
        total: totalApps,
        pending: pendingApps.total,
        underReview: underReviewApps.total,
        approved: approvedApps.total,
        rejected: rejectedApps.total,
        withdrawn: withdrawnApps.total,
      },
      shelters: {
        total: approvedShelters.total + pendingShelters.total,
        approved: approvedShelters.total,
        pending: pendingShelters.total,
      },
    };
  }
}
