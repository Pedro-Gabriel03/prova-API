const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const argon2 = require('argon2');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/prisma');

describe('seed de administrador local', () => {
  const email = `admin-seed-${randomUUID()}@local.test`;
  const password = 'admin-prova-123';

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  test('cria administrador com hash Argon2id que consegue autenticar', async () => {
    const seedResult = spawnSync(process.execPath, ['scripts/seed-admin.js'], {
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'test',
        ADMIN_NAME: 'Administrador de Teste',
        ADMIN_EMAIL: email,
        ADMIN_PASSWORD: password,
      },
    });

    expect(seedResult.status).toBe(0);

    const user = await prisma.user.findUnique({ where: { email } });
    expect(user).toMatchObject({ name: 'Administrador de Teste', email, role: 'admin' });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await argon2.verify(user.passwordHash, password)).toBe(true);

    const loginResponse = await request(app).post('/api/auth/login').send({ email, password });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.user).toMatchObject({ id: user.id, email, role: 'admin' });
    expect(jwt.verify(loginResponse.body.token, process.env.JWT_SECRET).role).toBe('admin');
  });
});
