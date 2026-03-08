import { Request, Response, NextFunction } from 'express';
import { CreateShelterUseCase } from '../../../application/use-cases/shelters/CreateShelterUseCase';
import { ApproveShelterUseCase } from '../../../application/use-cases/shelters/ApproveShelterUseCase';
import { GetSheltersUseCase } from '../../../application/use-cases/shelters/GetSheltersUseCase';
import { IShelterRepository } from '../../../domain/repositories/IShelterRepository';
import { NotFoundError } from '../../../application/errors/AppError';
import { toShelterDto } from '../../../application/dtos/ShelterDto';
import { sendSuccess, sendCreated } from '../middlewares/response';

export class ShelterController {
  constructor(
    private readonly createShelterUseCase: CreateShelterUseCase,
    private readonly approveShelterUseCase: ApproveShelterUseCase,
    private readonly getSheltersUseCase: GetSheltersUseCase,
    private readonly shelterRepository: IShelterRepository,
  ) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, pageSize, city, state, isApproved } = req.query;
      const result = await this.getSheltersUseCase.execute({
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 20,
        ...(city && { city: city as string }),
        ...(state && { state: state as string }),
        ...(isApproved !== undefined && { isApproved: isApproved === 'true' }),
      });
      sendSuccess(res, result.items, 200, result.meta);
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const shelter = await this.shelterRepository.findById(req.params.id);
      if (!shelter) throw new NotFoundError('Shelter', req.params.id);
      sendSuccess(res, toShelterDto(shelter));
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const shelter = await this.createShelterUseCase.execute(req.body, req.user!.userId);
      sendCreated(res, shelter);
    } catch (err) {
      next(err);
    }
  };

  approve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const shelter = await this.approveShelterUseCase.execute(req.params.id);
      sendSuccess(res, shelter);
    } catch (err) {
      next(err);
    }
  };
}
