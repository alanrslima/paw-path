import { Pet, Species, Gender, Size, PetPhoto } from '../../domain/entities/Pet';
import { PetStatusValue } from '../../domain/value-objects/PetStatus';

export interface PetPhotoDto {
  id: string;
  url: string;
  isPrimary: boolean;
}

export interface PetDto {
  id: string;
  name: string;
  species: Species;
  breed?: string;
  ageInMonths: number;
  ageLabel: string;
  gender: Gender;
  size: Size;
  color?: string;
  description: string;
  temperament: string[];
  isSterilized: boolean;
  isVaccinated: boolean;
  isMicrochipped: boolean;
  status: PetStatusValue;
  shelterId: string;
  photos: PetPhotoDto[];
  primaryPhotoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PetSummaryDto {
  id: string;
  name: string;
  species: Species;
  breed?: string;
  ageLabel: string;
  gender: Gender;
  size: Size;
  status: PetStatusValue;
  shelterId: string;
  primaryPhotoUrl?: string;
}

export function toPetDto(pet: Pet): PetDto {
  return {
    id: pet.id,
    name: pet.name,
    species: pet.species,
    breed: pet.breed,
    ageInMonths: pet.ageInMonths,
    ageLabel: pet.ageLabel,
    gender: pet.gender,
    size: pet.size,
    color: pet.color,
    description: pet.description,
    temperament: pet.temperament,
    isSterilized: pet.isSterilized,
    isVaccinated: pet.isVaccinated,
    isMicrochipped: pet.isMicrochipped,
    status: pet.status.value,
    shelterId: pet.shelterId,
    photos: pet.photos,
    primaryPhotoUrl: pet.primaryPhoto?.url,
    createdAt: pet.createdAt.toISOString(),
    updatedAt: pet.updatedAt.toISOString(),
  };
}

export function toPetSummaryDto(pet: Pet): PetSummaryDto {
  return {
    id: pet.id,
    name: pet.name,
    species: pet.species,
    breed: pet.breed,
    ageLabel: pet.ageLabel,
    gender: pet.gender,
    size: pet.size,
    status: pet.status.value,
    shelterId: pet.shelterId,
    primaryPhotoUrl: pet.primaryPhoto?.url,
  };
}
