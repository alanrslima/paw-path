import { Request, Response, NextFunction } from 'express';
import { CreatePetUseCase } from '../../../application/use-cases/pets/CreatePetUseCase';
import { UpdatePetUseCase } from '../../../application/use-cases/pets/UpdatePetUseCase';
import { DeletePetUseCase } from '../../../application/use-cases/pets/DeletePetUseCase';
import { GetPetByIdUseCase } from '../../../application/use-cases/pets/GetPetByIdUseCase';
import { SearchPetsUseCase } from '../../../application/use-cases/pets/SearchPetsUseCase';
import { UploadPetPhotoUseCase } from '../../../application/use-cases/pets/UploadPetPhotoUseCase';
import { sendSuccess, sendCreated, sendNoContent } from '../middlewares/response';
import { ValidationError } from '../../../application/errors/AppError';

export class PetController {
  constructor(
    private readonly createPetUseCase: CreatePetUseCase,
    private readonly updatePetUseCase: UpdatePetUseCase,
    private readonly deletePetUseCase: DeletePetUseCase,
    private readonly getPetByIdUseCase: GetPetByIdUseCase,
    private readonly searchPetsUseCase: SearchPetsUseCase,
    private readonly uploadPetPhotoUseCase: UploadPetPhotoUseCase,
  ) {}

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const {
        page, pageSize, minAgeMonths, maxAgeMonths,
        species, breed, gender, size, city, status, shelterId,
      } = req.query;

      const result = await this.searchPetsUseCase.execute({
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
        ...(species && { species: species as string }),
        ...(breed && { breed: breed as string }),
        ...(gender && { gender: gender as string }),
        ...(size && { size: size as string }),
        ...(city && { city: city as string }),
        ...(status && { status: status as string }),
        ...(shelterId && { shelterId: shelterId as string }),
        ...(minAgeMonths !== undefined && { minAgeMonths: Number(minAgeMonths) }),
        ...(maxAgeMonths !== undefined && { maxAgeMonths: Number(maxAgeMonths) }),
      } as Parameters<SearchPetsUseCase['execute']>[0]);

      sendSuccess(res, result.items, 200, result.meta);
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const pet = await this.getPetByIdUseCase.execute(req.params.id);
      sendSuccess(res, pet);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const pet = await this.createPetUseCase.execute(req.body, req.user!.userId);
      sendCreated(res, pet);
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const pet = await this.updatePetUseCase.execute(
        req.params.id,
        req.body,
        { id: req.user!.userId, role: req.user!.role },
      );
      sendSuccess(res, pet);
    } catch (err) {
      next(err);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.deletePetUseCase.execute(
        req.params.id,
        { id: req.user!.userId, role: req.user!.role },
      );
      sendNoContent(res);
    } catch (err) {
      next(err);
    }
  };

  uploadPhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.file) {
        throw new ValidationError('No file uploaded', [
          { field: 'file', message: 'A file is required' },
        ]);
      }

      const isPrimary = req.body.isPrimary === 'true';

      const pet = await this.uploadPetPhotoUseCase.execute(
        req.params.id,
        {
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          isPrimary,
        },
        { id: req.user!.userId, role: req.user!.role },
      );

      sendSuccess(res, pet);
    } catch (err) {
      next(err);
    }
  };
}
