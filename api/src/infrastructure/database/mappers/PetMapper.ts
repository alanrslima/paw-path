import { Pet as PrismaPet, PetPhoto as PrismaPetPhoto } from '@prisma/client';
import { Pet, Species, Gender, Size, PetPhoto } from '../../../domain/entities/Pet';
import { PetStatus, PetStatusValue } from '../../../domain/value-objects/PetStatus';

type PrismaPetWithPhotos = PrismaPet & { photos: PrismaPetPhoto[] };

export function prismaPetToDomain(record: PrismaPetWithPhotos): Pet {
  const photos: PetPhoto[] = record.photos.map((p) => ({
    id: p.id,
    url: p.url,
    isPrimary: p.isPrimary,
  }));

  return Pet.reconstitute({
    id: record.id,
    name: record.name,
    species: record.species as Species,
    breed: record.breed ?? undefined,
    ageInMonths: record.ageInMonths,
    gender: record.gender as Gender,
    size: record.size as Size,
    color: record.color ?? undefined,
    description: record.description,
    temperament: record.temperament,
    isSterilized: record.isSterilized,
    isVaccinated: record.isVaccinated,
    isMicrochipped: record.isMicrochipped,
    status: PetStatus.create(record.status as PetStatusValue),
    shelterId: record.shelterId,
    photos,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}

export function domainPetToPrismaData(pet: Pet): Omit<PrismaPet, 'createdAt' | 'updatedAt'> & {
  createdAt: Date;
  updatedAt: Date;
} {
  return {
    id: pet.id,
    name: pet.name,
    species: pet.species,
    breed: pet.breed ?? null,
    ageInMonths: pet.ageInMonths,
    gender: pet.gender,
    size: pet.size,
    color: pet.color ?? null,
    description: pet.description,
    temperament: pet.temperament,
    isSterilized: pet.isSterilized,
    isVaccinated: pet.isVaccinated,
    isMicrochipped: pet.isMicrochipped,
    status: pet.status.value,
    shelterId: pet.shelterId,
    createdAt: pet.createdAt,
    updatedAt: pet.updatedAt,
  };
}
