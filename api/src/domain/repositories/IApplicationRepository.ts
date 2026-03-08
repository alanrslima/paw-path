import { Application } from '../entities/Application';
import { ApplicationStatusValue } from '../value-objects/ApplicationStatus';
import { PaginatedResult, PaginationOptions } from './IPetRepository';

export interface ApplicationFilters {
  adopterId?: string;
  petId?: string;
  shelterId?: string;
  status?: ApplicationStatusValue;
}

export interface IApplicationRepository {
  findById(id: string): Promise<Application | null>;
  findAll(
    filters: ApplicationFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Application>>;
  findByAdopterAndPet(adopterId: string, petId: string): Promise<Application | null>;
  save(application: Application): Promise<void>;
  update(application: Application): Promise<void>;
  exists(id: string): Promise<boolean>;
}
