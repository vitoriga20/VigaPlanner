import { connectDatabase } from '../src/config/database';
import { config } from '../src/config';
import { User } from '../src/models';
import { hashPassword } from '../src/utils/password';

async function initAdmin(): Promise<void> {
  await connectDatabase();

  const username = config.admin.username;
  const existing = await User.findOne({ username }).exec();

  if (existing) {
    // eslint-disable-next-line no-console
    console.log(`Admin user "${username}" already exists.`);
    return;
  }

  const passwordHash = await hashPassword(config.admin.password);

  await User.create({
    username,
    passwordHash,
    nickname: username,
    avatar: '',
    points: 0,
    totalPoints: 0,
    level: 1,
    settings: {
      theme: 'auto',
      notifications: true,
      language: 'zh-CN',
      autoLogin: true
    }
  });

  // eslint-disable-next-line no-console
  console.log(`Admin user "${username}" has been created.`);
}

void initAdmin()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to initialize admin user', err);
    process.exit(1);
  });

