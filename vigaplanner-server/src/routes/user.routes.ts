import Router from '@koa/router';
import { userController } from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/auth';
import { validate } from '../middlewares/validator';
import { updateProfileSchema, updateSettingsSchema } from '../validators/user.validator';

const router = new Router({
  prefix: '/users'
});

router.use(authMiddleware);

router.get('/me', async (ctx) => userController.me(ctx as any));
router.put('/me', validate(updateProfileSchema), async (ctx) => userController.updateMe(ctx as any));
router.put(
  '/me/settings',
  validate(updateSettingsSchema),
  async (ctx) => userController.updateSettings(ctx as any)
);
router.get('/me/stats', async (ctx) => userController.stats(ctx as any));
router.get('/me/achievements', async (ctx) => userController.achievements(ctx as any));

export { router as userRouter };

