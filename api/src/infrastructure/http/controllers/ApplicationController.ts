import { Request, Response, NextFunction } from 'express';
import { SubmitApplicationUseCase } from '../../../application/use-cases/applications/SubmitApplicationUseCase';
import { ReviewApplicationUseCase } from '../../../application/use-cases/applications/ReviewApplicationUseCase';
import { WithdrawApplicationUseCase } from '../../../application/use-cases/applications/WithdrawApplicationUseCase';
import { GetApplicationsUseCase } from '../../../application/use-cases/applications/GetApplicationsUseCase';
import { ScheduleAppointmentUseCase } from '../../../application/use-cases/applications/ScheduleAppointmentUseCase';
import { IApplicationRepository } from '../../../domain/repositories/IApplicationRepository';
import { NotFoundError } from '../../../application/errors/AppError';
import { toApplicationDto } from '../../../application/dtos/ApplicationDto';
import { sendSuccess, sendCreated } from '../middlewares/response';

export class ApplicationController {
  constructor(
    private readonly submitApplicationUseCase: SubmitApplicationUseCase,
    private readonly reviewApplicationUseCase: ReviewApplicationUseCase,
    private readonly withdrawApplicationUseCase: WithdrawApplicationUseCase,
    private readonly getApplicationsUseCase: GetApplicationsUseCase,
    private readonly scheduleAppointmentUseCase: ScheduleAppointmentUseCase,
    private readonly applicationRepository: IApplicationRepository,
  ) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, pageSize, status, petId } = req.query;
      const result = await this.getApplicationsUseCase.execute(
        {
          page: page ? Number(page) : 1,
          pageSize: pageSize ? Number(pageSize) : 20,
          ...(status && { status: status as string }),
          ...(petId && { petId: petId as string }),
        } as Parameters<GetApplicationsUseCase['execute']>[0],
        { id: req.user!.userId, role: req.user!.role },
      );
      sendSuccess(res, result.items, 200, result.meta);
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const application = await this.applicationRepository.findById(req.params.id);
      if (!application) throw new NotFoundError('Application', req.params.id);
      sendSuccess(res, toApplicationDto(application));
    } catch (err) {
      next(err);
    }
  };

  submit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const application = await this.submitApplicationUseCase.execute(
        req.body,
        req.user!.userId,
      );
      sendCreated(res, application);
    } catch (err) {
      next(err);
    }
  };

  review = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const application = await this.reviewApplicationUseCase.execute(
        req.params.id,
        req.body,
        { id: req.user!.userId, role: req.user!.role },
      );
      sendSuccess(res, application);
    } catch (err) {
      next(err);
    }
  };

  withdraw = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const application = await this.withdrawApplicationUseCase.execute(
        req.params.id,
        req.user!.userId,
      );
      sendSuccess(res, application);
    } catch (err) {
      next(err);
    }
  };

  scheduleAppointment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const application = await this.scheduleAppointmentUseCase.execute(
        req.params.id,
        req.body,
        { id: req.user!.userId, role: req.user!.role },
      );
      sendCreated(res, application);
    } catch (err) {
      next(err);
    }
  };
}
