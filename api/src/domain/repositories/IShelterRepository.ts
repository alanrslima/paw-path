import { Shelter } from '../entities/Shelter';
import { PaginatedResult, PaginationOptions } from './IPetRepository';

export interface ShelterFilters {
  isApproved?: boolean;
  city?: string;
  state?: string;
}

export interface IShelterRepository {
  findById(id: string): Promise<Shelter | null>;
  findByOwnerId(ownerId: string): Promise<Shelter | null>;
  findAll(
    filters: ShelterFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Shelter>>;
  save(shelter: Shelter): Promise<void>;
  update(shelter: Shelter): Promise<void>;
  exists(id: string): Promise<boolean>;
  existsByOwnerId(ownerId: string): Promise<boolean>;
}
