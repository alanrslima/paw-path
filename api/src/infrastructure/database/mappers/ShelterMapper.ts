import { Shelter as PrismaShelter } from '@prisma/client';
import { Shelter } from '../../../domain/entities/Shelter';

export function prismaShelterToDomain(record: PrismaShelter): Shelter {
  return Shelter.reconstitute({
    id: record.id,
    name: record.name,
    description: record.description ?? undefined,
    address: {
      street: record.street,
      city: record.city,
      state: record.state,
      zipCode: record.zipCode,
    },
    phone: record.phone,
    email: record.email,
    website: record.website ?? undefined,
    logoUrl: record.logoUrl ?? undefined,
    isApproved: record.isApproved,
    ownerId: record.ownerId,
    createdAt: record.createdAt,
  });
}

export function domainShelterToPrisma(shelter: Shelter): Omit<PrismaShelter, 'createdAt'> & { createdAt: Date } {
  return {
    id: shelter.id,
    name: shelter.name,
    description: shelter.description ?? null,
    street: shelter.address.street,
    city: shelter.address.city,
    state: shelter.address.state,
    zipCode: shelter.address.zipCode,
    phone: shelter.phone,
    email: shelter.email,
    website: shelter.website ?? null,
    logoUrl: shelter.logoUrl ?? null,
    isApproved: shelter.isApproved,
    ownerId: shelter.ownerId,
    createdAt: shelter.createdAt,
  };
}
