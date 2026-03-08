import { Email } from '../value-objects/Email';

export enum UserRole {
  ADMIN = 'ADMIN',
  SHELTER_STAFF = 'SHELTER_STAFF',
  ADOPTER = 'ADOPTER',
}

export interface UserProps {
  id: string;
  email: Email;
  passwordHash: string;
  name: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserProps {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  phone?: string;
  role?: UserRole;
}

export class User {
  private readonly props: UserProps;

  private constructor(props: UserProps) {
    this.props = props;
  }

  static create(input: CreateUserProps): User {
    const now = new Date();
    return new User({
      id: input.id,
      email: Email.create(input.email),
      passwordHash: input.passwordHash,
      name: input.name.trim(),
      phone: input.phone,
      role: input.role ?? UserRole.ADOPTER,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  static reconstitute(props: UserProps): User {
    return new User(props);
  }

  // Getters
  get id(): string { return this.props.id; }
  get email(): Email { return this.props.email; }
  get passwordHash(): string { return this.props.passwordHash; }
  get name(): string { return this.props.name; }
  get phone(): string | undefined { return this.props.phone; }
  get role(): UserRole { return this.props.role; }
  get isActive(): boolean { return this.props.isActive; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  // Business logic
  isAdmin(): boolean {
    return this.props.role === UserRole.ADMIN;
  }

  isShelterStaff(): boolean {
    return this.props.role === UserRole.SHELTER_STAFF;
  }

  isAdopter(): boolean {
    return this.props.role === UserRole.ADOPTER;
  }

  hasRole(...roles: UserRole[]): boolean {
    return roles.includes(this.props.role);
  }

  deactivate(): User {
    if (!this.props.isActive) {
      throw new Error('User is already inactive');
    }
    return User.reconstitute({ ...this.props, isActive: false, updatedAt: new Date() });
  }

  changeRole(role: UserRole): User {
    return User.reconstitute({ ...this.props, role, updatedAt: new Date() });
  }

  updateProfile(name: string, phone?: string): User {
    return User.reconstitute({
      ...this.props,
      name: name.trim(),
      phone,
      updatedAt: new Date(),
    });
  }
}
