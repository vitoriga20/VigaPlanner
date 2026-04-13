import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { formatDate } from '../../src/utils/date';

describe('VigaPlanner backend auth flow', () => {
  let mongod: MongoMemoryServer;
  let app: any;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret';
    process.env.MONGODB_URI = '';
    process.env.JWT_EXPIRES_IN = '7d';
    process.env.JWT_REFRESH_EXPIRES_IN = '30d';

    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();

    const { connectDatabase } = await import('../../src/config/database');
    const { createApp } = await import('../../src/app');
    const { User } = await import('../../src/models');
    const { hashPassword } = await import('../../src/utils/password');

    await connectDatabase();
    app = createApp();

    const username = 'test-user';
    const password = 'test-pass-123';
    const passwordHash = await hashPassword(password);

    await User.create({
      username,
      passwordHash,
      nickname: 'Test User',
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
  });

  afterAll(async () => {
    const mongoose = await import('mongoose');
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  test('login -> create task -> create record -> stats & achievements', async () => {
    const loginRes = await request(app.callback()).post('/api/v1/auth/login').send({
      username: 'test-user',
      password: 'test-pass-123'
    });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token;
    expect(typeof token).toBe('string');

    const today = formatDate(new Date());

    const taskRes = await request(app.callback())
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Task',
        description: '',
        category: 'default',
        timeType: 'fullday',
        startTime: `${today}T00:00:00.000Z`,
        endTime: `${today}T00:00:00.000Z`,
        originalEndTime: undefined,
        repeatType: 'none',
        repeatDates: [today],
        totalPoints: 100,
        evaluationDimensions: [{ id: 'dim-1', name: 'Quality', weight: 1, description: '' }],
        completionType: 'continuous',
        completionCondition: undefined,
        isActive: true
      });

    expect(taskRes.status).toBe(200);
    const taskId = taskRes.body.data.id;

    const recordRes = await request(app.callback())
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${token}`)
      .send({
        taskId,
        date: today,
        points: 0,
        dimensions: [{ id: 'dim-1', name: 'Quality', score: 100, weight: 1 }],
        note: 'nice',
        conditionMet: undefined,
        completedAt: new Date().toISOString()
      });

    expect(recordRes.status).toBe(200);
    expect(recordRes.body.data.userPoints.totalPoints).toBe(100);
    expect(recordRes.body.data.record.points).toBe(100);

    const statsRes = await request(app.callback())
      .get('/api/v1/users/me/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalTasks).toBe(1);
    expect(statsRes.body.data.completedTasks).toBe(1);
    expect(statsRes.body.data.streak).toBeGreaterThanOrEqual(1);

    const achievementsRes = await request(app.callback())
      .get('/api/v1/users/me/achievements')
      .set('Authorization', `Bearer ${token}`);

    expect(achievementsRes.status).toBe(200);
    const earnedTypes = (achievementsRes.body.data ?? []).map((a: any) => a.type);
    expect(earnedTypes).toContain('first_check');
  });
});

