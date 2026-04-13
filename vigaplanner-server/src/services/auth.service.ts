import { User } from '../models';
import { comparePassword, hashPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';
import { config } from '../config';

export class AuthService {
  async login(username: string, password: string) {
    const user = await User.findOne({ username }).exec();
    if (!user) {
      const err = new Error('Invalid username or password') as Error & { status?: number; code?: string };
      err.status = 401;
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const ok = await comparePassword(password, user.passwordHash);
    if (!ok) {
      const err = new Error('Invalid username or password') as Error & { status?: number; code?: string };
      err.status = 401;
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const { token, expiresIn } = signAccessToken(user);
    const refreshToken = await hashPassword(`${user.id}-${Date.now().toString()}`);

    user.refreshToken = refreshToken;
    user.lastLoginAt = new Date();
    await user.save();

    return {
      user,
      token,
      refreshToken,
      expiresIn
    };
  }

  async autoLogin(refreshToken: string) {
    const user = await User.findOne({ refreshToken }).exec();
    if (!user) {
      const err = new Error('刷新令牌无效或已过期，请重新登录') as Error & {
        status?: number;
        code?: string;
      };
      err.status = 401;
      err.code = 'REFRESH_TOKEN_INVALID';
      throw err;
    }

    const { token, expiresIn } = signAccessToken(user);
    const newRefreshToken = await hashPassword(`${user.id}-${Date.now().toString()}`);
    user.refreshToken = newRefreshToken;
    user.lastLoginAt = new Date();
    await user.save();

    return {
      user,
      token,
      refreshToken: newRefreshToken,
      expiresIn
    };
  }

  async refresh(refreshToken: string) {
    const user = await User.findOne({ refreshToken }).exec();
    if (!user) {
      const err = new Error('刷新令牌无效或已过期，请重新登录') as Error & {
        status?: number;
        code?: string;
      };
      err.status = 401;
      err.code = 'REFRESH_TOKEN_INVALID';
      throw err;
    }

    const { token, expiresIn } = signAccessToken(user);
    const newRefreshToken = await hashPassword(`${user.id}-${Date.now().toString()}`);
    user.refreshToken = newRefreshToken;
    await user.save();

    return {
      token,
      refreshToken: newRefreshToken,
      expiresIn
    };
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await User.findById(userId).exec();
    if (!user) {
      const err = new Error('User not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'USER_NOT_FOUND';
      throw err;
    }

    const ok = await comparePassword(oldPassword, user.passwordHash);
    if (!ok) {
      const err = new Error('旧密码不正确') as Error & { status?: number; code?: string };
      err.status = 400;
      err.code = 'OLD_PASSWORD_INCORRECT';
      throw err;
    }

    user.passwordHash = await hashPassword(newPassword);
    user.refreshToken = undefined;
    await user.save();
  }

  async logout(userId: string) {
    const user = await User.findById(userId).exec();
    if (!user) {
      const err = new Error('User not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'USER_NOT_FOUND';
      throw err;
    }
    user.refreshToken = undefined;
    await user.save();
  }
}

export const authService = new AuthService();

