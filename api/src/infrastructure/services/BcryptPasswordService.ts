import bcrypt from 'bcrypt';
import { IPasswordService } from '../../application/services/IPasswordService';

const SALT_ROUNDS = 10;

export class BcryptPasswordService implements IPasswordService {
  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, SALT_ROUNDS);
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
