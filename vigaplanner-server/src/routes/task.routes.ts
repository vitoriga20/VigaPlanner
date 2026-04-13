import Router from '@koa/router';
import { authMiddleware } from '../middlewares/auth';
import { validate } from '../middlewares/validator';
import { taskController } from '../controllers/task.controller';
import { createTaskSchema, updateTaskSchema } from '../validators/task.validator';

const router = new Router({
  prefix: '/tasks'
});

router.use(authMiddleware);

router.get('/', async (ctx) => taskController.list(ctx as any));
router.get('/:id', async (ctx) => taskController.getOne(ctx as any));

router.post('/', validate(createTaskSchema), async (ctx) => taskController.create(ctx as any));

router.put('/:id', validate(updateTaskSchema), async (ctx) => taskController.update(ctx as any));

router.delete('/:id', async (ctx) => taskController.deleteOne(ctx as any));

router.get('/:id/dates', async (ctx) => taskController.getDates(ctx as any));

export { router as taskRouter };

