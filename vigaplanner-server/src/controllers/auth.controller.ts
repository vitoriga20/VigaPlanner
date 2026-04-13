import type { Context } from 'koa';
import { authService } from '../services/auth.service';
import { success } from '../utils/response';
import type { AuthState } from '../middlewares/auth';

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

export class AuthController {
  async login(ctx: Context): Promise<void> {
    const { username, password } = ctx.request.body as { username: string; password: string };
    const result = await authService.login(username, password);
    success(ctx, {
      user: toUserResponse(result.user),
      token: result.token,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn
    });
  }

  async autoLogin(ctx: Context): Promise<void> {
    const { refreshToken } = ctx.request.body as { refreshToken: string };
    const result = await authService.autoLogin(refreshToken);
    success(ctx, {
      user: toUserResponse(result.user),
      token: result.token,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn
    });
  }

  async refresh(ctx: Context): Promise<void> {
    const { refreshToken } = ctx.request.body as { refreshToken: string };
    const result = await authService.refresh(refreshToken);
    success(ctx, {
      token: result.token,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn
    });
  }

  async changePassword(ctx: Context & { state: AuthState }): Promise<void> {
    const { oldPassword, newPassword } = ctx.request.body as {
      oldPassword: string;
      newPassword: string;
    };
    const userId = ctx.state.user.id;
    await authService.changePassword(userId, oldPassword, newPassword);
    success(ctx, null, '密码修改成功，请重新登录');
  }

  async logout(ctx: Context & { state: AuthState }): Promise<void> {
    const userId = ctx.state.user.id;
    await authService.logout(userId);
    success(ctx, null, '退出登录成功');
  }
}

export const authController = new AuthController();

