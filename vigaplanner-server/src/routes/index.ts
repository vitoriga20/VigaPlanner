import Router from '@koa/router';
import { authRouter } from './auth.routes';
import { userRouter } from './user.routes';
import { taskRouter } from './task.routes';
import { recordRouter } from './record.routes';
import { achievementRouter } from './achievement.routes';
import { syncRouter } from './sync.routes';

const apiRouter = new Router({
  prefix: '/api/v1'
});

apiRouter.get('/health', async (ctx) => {
  ctx.body = {
    success: true,
    data: {
      status: 'ok'
    }
  };
});

apiRouter.use(authRouter.routes(), authRouter.allowedMethods());
apiRouter.use(userRouter.routes(), userRouter.allowedMethods());
apiRouter.use(taskRouter.routes(), taskRouter.allowedMethods());
apiRouter.use(recordRouter.routes(), recordRouter.allowedMethods());
apiRouter.use(achievementRouter.routes(), achievementRouter.allowedMethods());
apiRouter.use(syncRouter.routes(), syncRouter.allowedMethods());

export { apiRouter };

