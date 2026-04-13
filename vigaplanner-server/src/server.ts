import { createApp } from './app';
import { connectDatabase } from './config/database';
import { config } from './config';

async function bootstrap(): Promise<void> {
  await connectDatabase();

  const app = createApp();

  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[Server] Listening on port ${config.port}`);
  });
}

void bootstrap();

