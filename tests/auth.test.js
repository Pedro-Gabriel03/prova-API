const request = require('supertest');
const argon2 = require('argon2');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/prisma');

afterAll(() => prisma.$disconnect());

describe('Autenticação (/api/auth)', () => {
  const password = 'Senha-forte-123';
  const email = `auth-${Date.now()}@example.com`;
  let user;
  let token;

  test('registra usuário com e-mail normalizado e hash Argon2id sem aceitar perfil admin', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Usuário de Teste',
      email: `  ${email.toUpperCase()}  `,
      password,
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ name: 'Usuário de Teste', email, role: 'user' });
    expect(response.body.passwordHash).toBeUndefined();

    user = await prisma.user.findUnique({ where: { email } });
    expect(user.passwordHash).not.toBe(password);
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await argon2.verify(user.passwordHash, password)).toBe(true);
    expect(user.role).toBe('user');
  });

  test('rejeita e-mail duplicado após normalizar maiúsculas e espaços', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Outro Usuário',
      email: ` ${email.toUpperCase()} `,
      password,
    });

    expect(response.status).toBe(409);
    expect(response.body.status).toBe(409);
  });

  test('valida os campos obrigatórios do cadastro', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'email-inválido',
      password: 'curta',
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ status: 400, message: 'Dados inválidos.' });
    expect(response.body.errors).toEqual(expect.arrayContaining([
      { field: 'name', message: 'Nome é obrigatório e deve ter até 100 caracteres.' },
      { field: 'email', message: 'Informe um e-mail válido.' },
      { field: 'password', message: 'Senha deve ter entre 8 e 36 caracteres.' },
    ]));
    expect(response.body).not.toHaveProperty('issues');
  });

  test('faz login e emite JWT com subject, perfil e expiração', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: email.toUpperCase(),
      password,
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: user.id, email, role: 'user' });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(typeof response.body.token).toBe('string');

    token = response.body.token;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    expect(payload.sub).toBe(String(user.id));
    expect(payload.role).toBe('user');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  test.each([
    ['e-mail inexistente', `missing-${Date.now()}@example.com`, password],
    ['senha incorreta', email, 'Senha-errada-123'],
  ])('responde com a mesma falha 401 para %s', async (_case, loginEmail, loginPassword) => {
    const response = await request(app).post('/api/auth/login').send({
      email: loginEmail,
      password: loginPassword,
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('E-mail ou senha inválidos.');
  });

  test('retorna identidade pública com token válido e rejeita token ausente ou expirado', async () => {
    const validResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    const missingResponse = await request(app).get('/api/auth/me');
    const expiredToken = jwt.sign(
      { sub: String(user.id), role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: -1 },
    );
    const expiredResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    const invalidResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(validResponse.status).toBe(200);
    expect(validResponse.body).toMatchObject({ id: user.id, name: user.name, email, role: 'user' });
    expect(validResponse.body.passwordHash).toBeUndefined();
    expect(missingResponse.status).toBe(401);
    expect(expiredResponse.status).toBe(401);
    expect(invalidResponse.status).toBe(401);
  });
});
