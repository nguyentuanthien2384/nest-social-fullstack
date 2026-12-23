import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { UserMailService } from './../src/mail/user-mail.service';
import { PrismaService } from './../src/prisma/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(UserMailService)
      .useValue({
        sendMailWelcome: jest.fn().mockResolvedValue(undefined),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('/ (GET) should reject unauthenticated requests with 401', () => {
    return request(app.getHttpServer()).get('/').expect(401);
  });

  it('/health (GET) should report database up with 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);

    const body = res.body as {
      status: string;
      info: { database: { status: string } };
    };
    expect(body.status).toBe('ok');
    expect(body.info.database.status).toBe('up');
  });

  it('/posts/feed (GET) should return public feed envelope with 200', async () => {
    const res = await request(app.getHttpServer())
      .get('/posts/feed')
      .expect(200);

    const body = res.body as {
      statusCode: number;
      data: { items: unknown[]; hasNextPage: boolean };
    };
    expect(body.statusCode).toBe(200);
    expect(Array.isArray(body.data.items)).toBe(true);
  });

  it('should handle auth, profile, RBAC, post, and comment lifecycle', async () => {
    const email = `e2e_${Date.now()}@example.com`;
    const password = 'Password@123';
    const prisma = app.get(PrismaService);

    try {
      // 1. Register
      const regRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password, name: 'E2E Test User' })
        .expect(201);
      const regBody = regRes.body as {
        data: { accessToken: string; user: { email: string } };
      };
      expect(regBody.data.accessToken).toBeTruthy();
      expect(regBody.data.user.email).toBe(email);

      // 2. Login
      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password })
        .expect(200);
      const loginBody = loginRes.body as { data: { accessToken: string } };
      const token = loginBody.data.accessToken;
      expect(token).toBeTruthy();

      // 3. Profile
      const profileRes = await request(app.getHttpServer())
        .get('/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      const profileBody = profileRes.body as { data: { email: string } };
      expect(profileBody.data.email).toBe(email);

      // 4. RBAC: regular USER cannot access /config
      await request(app.getHttpServer())
        .get('/config')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // 5. Post -> Comment -> Delete Post
      const postRes = await request(app.getHttpServer())
        .post('/posts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'E2E Post',
          content: 'Created during E2E test',
          published: true,
        })
        .expect(201);
      const postBody = postRes.body as { data: { id: number } };
      const postId = postBody.data.id;
      expect(postId).toBeGreaterThan(0);

      await request(app.getHttpServer())
        .post(`/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${token}`)
        .send({ content: 'E2E Comment' })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
    }
  });
});
