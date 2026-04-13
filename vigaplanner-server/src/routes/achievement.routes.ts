import Router from '@koa/router';
import { authMiddleware } from '../middlewares/auth';
import { achievementController } from '../controllers/achievement.controller';

const router = new Router({
  prefix: '/achievements'
});

router.use(authMiddleware);

router.get('/', async (ctx) => achievementController.list(ctx as any));
router.get('/types', async (ctx) => achievementController.types(ctx as any));

export { router as achievementRouter };

