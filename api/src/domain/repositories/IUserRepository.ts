import { User, UserRole } from '../entities/User';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(options?: { role?: UserRole; isActive?: boolean }): Promise<User[]>;
  save(user: User): Promise<void>;
  update(user: User): Promise<void>;
  exists(id: string): Promise<boolean>;
  existsByEmail(email: string): Promise<boolean>;
}
