import Router from '@koa/router';
import { authMiddleware } from '../middlewares/auth';
import { validate } from '../middlewares/validator';
import { uploadSyncSchema, mergeSyncSchema } from '../validators/sync.validator';
import { syncController } from '../controllers/sync.controller';

const router = new Router({
  prefix: '/sync'
});

router.use(authMiddleware);

router.post('/upload', validate(uploadSyncSchema), async (ctx) => syncController.upload(ctx as any));
router.get('/download', async (ctx) => syncController.download(ctx as any));
router.post('/merge', validate(mergeSyncSchema), async (ctx) => syncController.merge(ctx as any));

export { router as syncRouter };

