import type { Context } from 'koa';
import { userService } from '../services/user.service';
import { success } from '../utils/response';
import type { AuthState } from '../middlewares/auth';
import { Achievement } from '../models';

function toUserResponse(user: any) {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    avatar: user.avatar,
    points: user.points,
    totalPoints: user.totalPoints,
    level: user.level,
    settings: user.settings,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  };
}

export class UserController {
  async me(ctx: Context & { state: AuthState }): Promise<void> {
    const user = await userService.getMe(ctx.state.user.id);
    success(ctx, toUserResponse(user));
  }

  async updateMe(ctx: Context & { state: AuthState }): Promise<void> {
    const { nickname, avatar } = ctx.request.body as { nickname?: string; avatar?: string };
    const user = await userService.updateProfile(ctx.state.user.id, { nickname, avatar });
    success(ctx, toUserResponse(user));
  }

  async updateSettings(ctx: Context & { state: AuthState }): Promise<void> {
    const settings = await userService.updateSettings(ctx.state.user.id, ctx.request.body as any);
    success(ctx, { settings });
  }

  async stats(ctx: Context & { state: AuthState }): Promise<void> {
    const stats = await userService.getStats(ctx.state.user.id);
    success(ctx, stats);
  }

  async achievements(ctx: Context & { state: AuthState }): Promise<void> {
    const list = await Achievement.find({ userId: ctx.state.user.id }).exec();
    success(ctx, list);
  }
}

export const userController = new UserController();

