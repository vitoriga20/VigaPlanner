import type { Context } from 'koa';
import type { AuthState } from '../middlewares/auth';
import { achievementService } from '../services/achievement.service';
import { success } from '../utils/response';

export class AchievementController {
  async list(ctx: Context & { state: AuthState }): Promise<void> {
    const list = await achievementService.listUserAchievements(ctx.state.user.id);
    success(ctx, { achievements: list });
  }

  async types(ctx: Context & { state: AuthState }): Promise<void> {
    const list = achievementService.listTypes();
    success(ctx, { types: list });
  }
}

export const achievementController = new AchievementController();

