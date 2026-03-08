export interface ShelterAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface ShelterProps {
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
  createdAt: Date;
}

export interface CreateShelterProps {
  id: string;
  name: string;
  description?: string;
  address: ShelterAddress;
  phone: string;
  email: string;
  website?: string;
  ownerId: string;
}

export class Shelter {
  private readonly props: ShelterProps;

  private constructor(props: ShelterProps) {
    this.props = props;
  }

  static create(input: CreateShelterProps): Shelter {
    if (!input.name.trim()) {
      throw new Error('Shelter name cannot be empty');
    }
    if (!input.phone.trim()) {
      throw new Error('Shelter phone cannot be empty');
    }
    if (!input.email.trim()) {
      throw new Error('Shelter email cannot be empty');
    }
    if (!input.address.city.trim() || !input.address.state.trim()) {
      throw new Error('Shelter address must include city and state');
    }

    return new Shelter({
      id: input.id,
      name: input.name.trim(),
      description: input.description?.trim(),
      address: {
        street: input.address.street.trim(),
        city: input.address.city.trim(),
        state: input.address.state.trim(),
        zipCode: input.address.zipCode.trim(),
      },
      phone: input.phone.trim(),
      email: input.email.trim().toLowerCase(),
      website: input.website?.trim(),
      logoUrl: undefined,
      isApproved: false,
      ownerId: input.ownerId,
      createdAt: new Date(),
    });
  }

  static reconstitute(props: ShelterProps): Shelter {
    return new Shelter(props);
  }

  // Getters
  get id(): string { return this.props.id; }
  get name(): string { return this.props.name; }
  get description(): string | undefined { return this.props.description; }
  get address(): ShelterAddress { return { ...this.props.address }; }
  get phone(): string { return this.props.phone; }
  get email(): string { return this.props.email; }
  get website(): string | undefined { return this.props.website; }
  get logoUrl(): string | undefined { return this.props.logoUrl; }
  get isApproved(): boolean { return this.props.isApproved; }
  get ownerId(): string { return this.props.ownerId; }
  get createdAt(): Date { return this.props.createdAt; }

  // Business logic
  approve(): Shelter {
    if (this.props.isApproved) {
      throw new Error('Shelter is already approved');
    }
    return Shelter.reconstitute({ ...this.props, isApproved: true });
  }

  updateProfile(updates: Partial<Pick<ShelterProps,
    'name' | 'description' | 'phone' | 'email' | 'website' | 'address'
  >>): Shelter {
    return Shelter.reconstitute({ ...this.props, ...updates });
  }

  setLogoUrl(url: string): Shelter {
    return Shelter.reconstitute({ ...this.props, logoUrl: url });
  }
}
