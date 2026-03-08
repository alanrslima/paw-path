import { Request, Response, NextFunction } from 'express';
import { GetPlatformStatsUseCase } from '../../../application/use-cases/admin/GetPlatformStatsUseCase';
import { ManageUserUseCase } from '../../../application/use-cases/admin/ManageUserUseCase';
import { sendSuccess } from '../middlewares/response';

export class AdminController {
  constructor(
    private readonly getStatsUseCase: GetPlatformStatsUseCase,
    private readonly manageUserUseCase: ManageUserUseCase,
  ) {}

  getStats = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await this.getStatsUseCase.execute();
      sendSuccess(res, stats);
    } catch (err) {
      next(err);
    }
  };

  listUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { role, isActive } = req.query;
      const users = await this.manageUserUseCase.listUsers({
        ...(role && { role: role as string }),
        ...(isActive !== undefined && { isActive: isActive === 'true' }),
      } as Parameters<ManageUserUseCase['listUsers']>[0]);
      sendSuccess(res, users);
    } catch (err) {
      next(err);
    }
  };

  changeUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.manageUserUseCase.changeRole(
        req.params.id,
        req.body,
        req.user!.userId,
      );
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  };

  deactivateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.manageUserUseCase.deactivate(req.params.id, req.user!.userId);
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  };
}
