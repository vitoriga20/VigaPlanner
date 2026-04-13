import Router from '@koa/router';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middlewares/validator';
import { authMiddleware } from '../middlewares/auth';
import {
  loginSchema,
  autoLoginSchema,
  refreshSchema,
  changePasswordSchema
} from '../validators/auth.validator';

const router = new Router({
  prefix: '/auth'
});

router.post('/login', validate(loginSchema), async (ctx) => authController.login(ctx));

router.post('/auto-login', validate(autoLoginSchema), async (ctx) =>
  authController.autoLogin(ctx)
);

router.post('/refresh', validate(refreshSchema), async (ctx) => authController.refresh(ctx));

router.put(
  '/password',
  authMiddleware,
  validate(changePasswordSchema),
  async (ctx) => authController.changePassword(ctx as any)
);

// 简单的 logout：清除 refreshToken（可根据需要调整）
router.post('/logout', authMiddleware, async (ctx) => authController.logout(ctx as any));

export { router as authRouter };

