import Router from '@koa/router';
import { authMiddleware } from '../middlewares/auth';
import { validate } from '../middlewares/validator';
import { createRecordSchema, updateRecordSchema } from '../validators/record.validator';
import { recordController } from '../controllers/record.controller';

const router = new Router({
  prefix: '/records'
});

router.use(authMiddleware);

router.get('/', async (ctx) => recordController.list(ctx as any));
router.post('/', validate(createRecordSchema), async (ctx) => recordController.create(ctx as any));
router.put('/:id', validate(updateRecordSchema), async (ctx) => recordController.update(ctx as any));
router.delete('/:id', async (ctx) => recordController.deleteOne(ctx as any));

// must be defined before /:id to avoid treating "task" as a record id
router.get('/task/:taskId', async (ctx) => recordController.byTask(ctx as any));
router.get('/date/:date', async (ctx) => recordController.byDate(ctx as any));

router.get('/:id', async (ctx) => recordController.getOne(ctx as any));

export { router as recordRouter };

