import { Shelter, ShelterAddress } from '../../domain/entities/Shelter';

export interface ShelterDto {
  id: string;
  name: string;
  description?: string;
  address: ShelterAddress;
  phone: string;
  email: string;
  website?: string;
  logoUrl?: string;
  isApproved: boolean;
  ownerId: string;
  createdAt: string;
}

export interface ShelterSummaryDto {
  id: string;
  name: string;
  city: string;
  state: string;
  logoUrl?: string;
  isApproved: boolean;
}

export function toShelterDto(shelter: Shelter): ShelterDto {
  return {
    id: shelter.id,
    name: shelter.name,
    description: shelter.description,
    address: shelter.address,
    phone: shelter.phone,
    email: shelter.email,
    website: shelter.website,
    logoUrl: shelter.logoUrl,
    isApproved: shelter.isApproved,
    ownerId: shelter.ownerId,
    createdAt: shelter.createdAt.toISOString(),
  };
}

export function toShelterSummaryDto(shelter: Shelter): ShelterSummaryDto {
  return {
    id: shelter.id,
    name: shelter.name,
    city: shelter.address.city,
    state: shelter.address.state,
    logoUrl: shelter.logoUrl,
    isApproved: shelter.isApproved,
  };
}
