import { PetStatus, PetStatusValue } from '../value-objects/PetStatus';

export enum Species {
  DOG = 'DOG',
  CAT = 'CAT',
  BIRD = 'BIRD',
  RABBIT = 'RABBIT',
  OTHER = 'OTHER',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export enum Size {
  SMALL = 'SMALL',
  MEDIUM = 'MEDIUM',
  LARGE = 'LARGE',
  EXTRA_LARGE = 'EXTRA_LARGE',
}

export interface PetPhoto {
  id: string;
  url: string;
  isPrimary: boolean;
}

export interface PetProps {
  id: string;
  name: string;
  species: Species;
  breed?: string;
  ageInMonths: number;
  gender: Gender;
  size: Size;
  color?: string;
  description: string;
  temperament: string[];
  isSterilized: boolean;
  isVaccinated: boolean;
  isMicrochipped: boolean;
  status: PetStatus;
  shelterId: string;
  photos: PetPhoto[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePetProps {
  id: string;
  name: string;
  species: Species;
  breed?: string;
  ageInMonths: number;
  gender: Gender;
  size: Size;
  color?: string;
  description: string;
  temperament?: string[];
  isSterilized?: boolean;
  isVaccinated?: boolean;
  isMicrochipped?: boolean;
  shelterId: string;
}

export class Pet {
  private readonly props: PetProps;

  private constructor(props: PetProps) {
    this.props = props;
  }

  static create(input: CreatePetProps): Pet {
    if (input.ageInMonths < 0) {
      throw new Error('Pet age cannot be negative');
    }
    if (!input.name.trim()) {
      throw new Error('Pet name cannot be empty');
    }
    if (!input.description.trim()) {
      throw new Error('Pet description cannot be empty');
    }

    const now = new Date();
    return new Pet({
      id: input.id,
      name: input.name.trim(),
      species: input.species,
      breed: input.breed?.trim(),
      ageInMonths: input.ageInMonths,
      gender: input.gender,
      size: input.size,
      color: input.color?.trim(),
      description: input.description.trim(),
      temperament: input.temperament ?? [],
      isSterilized: input.isSterilized ?? false,
      isVaccinated: input.isVaccinated ?? false,
      isMicrochipped: input.isMicrochipped ?? false,
      status: PetStatus.available(),
      shelterId: input.shelterId,
      photos: [],
      createdAt: now,
      updatedAt: now,
    });
  }

  static reconstitute(props: PetProps): Pet {
    return new Pet(props);
  }

  // Getters
  get id(): string { return this.props.id; }
  get name(): string { return this.props.name; }
  get species(): Species { return this.props.species; }
  get breed(): string | undefined { return this.props.breed; }
  get ageInMonths(): number { return this.props.ageInMonths; }
  get gender(): Gender { return this.props.gender; }
  get size(): Size { return this.props.size; }
  get color(): string | undefined { return this.props.color; }
  get description(): string { return this.props.description; }
  get temperament(): string[] { return [...this.props.temperament]; }
  get isSterilized(): boolean { return this.props.isSterilized; }
  get isVaccinated(): boolean { return this.props.isVaccinated; }
  get isMicrochipped(): boolean { return this.props.isMicrochipped; }
  get status(): PetStatus { return this.props.status; }
  get shelterId(): string { return this.props.shelterId; }
  get photos(): PetPhoto[] { return [...this.props.photos]; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  // Computed
  get primaryPhoto(): PetPhoto | undefined {
    return this.props.photos.find((p) => p.isPrimary) ?? this.props.photos[0];
  }

  get ageLabel(): string {
    const months = this.props.ageInMonths;
    if (months < 12) return `${months} month${months === 1 ? '' : 's'}`;
    const years = Math.floor(months / 12);
    return `${years} year${years === 1 ? '' : 's'}`;
  }

  // Business logic
  isAvailable(): boolean {
    return this.props.status.isAvailable();
  }

  putOnHold(): Pet {
    const newStatus = this.props.status.transitionTo(PetStatusValue.ON_HOLD);
    return Pet.reconstitute({ ...this.props, status: newStatus, updatedAt: new Date() });
  }

  markAsAdopted(): Pet {
    const newStatus = this.props.status.transitionTo(PetStatusValue.ADOPTED);
    return Pet.reconstitute({ ...this.props, status: newStatus, updatedAt: new Date() });
  }

  makeAvailable(): Pet {
    const newStatus = this.props.status.transitionTo(PetStatusValue.AVAILABLE);
    return Pet.reconstitute({ ...this.props, status: newStatus, updatedAt: new Date() });
  }

  addPhoto(photo: PetPhoto): Pet {
    const existing = this.props.photos.find((p) => p.id === photo.id);
    if (existing) {
      throw new Error(`Photo with id ${photo.id} already exists`);
    }

    // If this is the first photo or explicitly primary, ensure only one is primary
    let photos = [...this.props.photos];
    if (photo.isPrimary) {
      photos = photos.map((p) => ({ ...p, isPrimary: false }));
    }
    photos.push(photo);

    return Pet.reconstitute({ ...this.props, photos, updatedAt: new Date() });
  }

  removePhoto(photoId: string): Pet {
    const photos = this.props.photos.filter((p) => p.id !== photoId);
    return Pet.reconstitute({ ...this.props, photos, updatedAt: new Date() });
  }

  update(updates: Partial<Pick<PetProps,
    'name' | 'breed' | 'ageInMonths' | 'size' | 'color' |
    'description' | 'temperament' | 'isSterilized' | 'isVaccinated' | 'isMicrochipped'
  >>): Pet {
    if (updates.ageInMonths !== undefined && updates.ageInMonths < 0) {
      throw new Error('Pet age cannot be negative');
    }
    return Pet.reconstitute({ ...this.props, ...updates, updatedAt: new Date() });
  }
}
