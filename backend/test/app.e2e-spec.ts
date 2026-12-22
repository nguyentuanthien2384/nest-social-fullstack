import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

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
});
