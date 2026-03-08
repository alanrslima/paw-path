import { Pet, Species, Gender, Size } from '../entities/Pet';
import { PetStatusValue } from '../value-objects/PetStatus';

export interface PetSearchFilters {
  species?: Species;
  breed?: string;
  minAgeMonths?: number;
  maxAgeMonths?: number;
  gender?: Gender;
  size?: Size;
  city?: string;
  status?: PetStatusValue;
  shelterId?: string;
}

export interface PaginationOptions {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface IPetRepository {
  findById(id: string): Promise<Pet | null>;
  findAll(
    filters: PetSearchFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Pet>>;
  findByShelterId(shelterId: string): Promise<Pet[]>;
  save(pet: Pet): Promise<void>;
  update(pet: Pet): Promise<void>;
  delete(id: string): Promise<void>;
  exists(id: string): Promise<boolean>;
}
