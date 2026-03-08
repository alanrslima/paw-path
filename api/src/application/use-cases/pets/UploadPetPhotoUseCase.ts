import { v4 as uuidv4 } from 'uuid';
import { IPetRepository } from '../../../domain/repositories/IPetRepository';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { IStorageService } from '../../services/IStorageService';
import { NotFoundError, ForbiddenError, ValidationError } from '../../errors/AppError';
import { UserRole } from '../../../domain/entities/User';
import { PetDto, toPetDto } from '../../dtos/PetDto';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadPetPhotoInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  isPrimary?: boolean;
}

export interface UploadPetPhotoActor {
  id: string;
  role: UserRole;
}

export class UploadPetPhotoUseCase {
  constructor(
    private readonly petRepository: IPetRepository,
    private readonly shelterRepository: IShelterRepository,
    private readonly storageService: IStorageService,
  ) {}

  async execute(
    petId: string,
    input: UploadPetPhotoInput,
    actor: UploadPetPhotoActor,
  ): Promise<PetDto> {
    if (!ALLOWED_MIME_TYPES.includes(input.mimeType)) {
      throw new ValidationError('Invalid file type. Allowed: JPEG, PNG, WebP', [
        { field: 'file', message: `MIME type "${input.mimeType}" is not allowed` },
      ]);
    }
    if (input.buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new ValidationError('File too large. Maximum size is 5 MB', [
        { field: 'file', message: 'File exceeds 5 MB limit' },
      ]);
    }

    const pet = await this.petRepository.findById(petId);
    if (!pet) throw new NotFoundError('Pet', petId);

    if (actor.role !== UserRole.ADMIN) {
      const shelter = await this.shelterRepository.findByOwnerId(actor.id);
      if (!shelter || shelter.id !== pet.shelterId) {
        throw new ForbiddenError('You can only add photos to your own shelter\'s pets');
      }
    }

    const ext = input.originalName.split('.').pop() ?? 'jpg';
    const filename = `pets/${petId}/${uuidv4()}.${ext}`;
    const { url } = await this.storageService.upload(input.buffer, filename, input.mimeType);

    const isPrimary = input.isPrimary ?? pet.photos.length === 0;
    const updatedPet = pet.addPhoto({ id: uuidv4(), url, isPrimary });
    await this.petRepository.update(updatedPet);

    return toPetDto(updatedPet);
  }
}
