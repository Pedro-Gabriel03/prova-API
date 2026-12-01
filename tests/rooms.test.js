const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/prisma');

afterAll(() => prisma.$disconnect());

describe('CRUD de salas (/api/rooms)', () => {
  const nomeDaSala = 'Sala de Teste ' + Date.now();
  let salaId;
  const adminToken = jwt.sign({ sub: '1', role: 'admin' }, process.env.JWT_SECRET);
  const userToken = jwt.sign({ sub: '2', role: 'user' }, process.env.JWT_SECRET);

  test('bloqueia mutações de sala sem autenticação ou perfil admin', async () => {
    const unauthenticatedResponse = await request(app).post('/api/rooms').send({
      name: nomeDaSala,
      capacity: 10,
      location: 'Bloco A',
    });
    const forbiddenResponse = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: nomeDaSala, capacity: 10, location: 'Bloco A' });

    expect(unauthenticatedResponse.status).toBe(401);
    expect(forbiddenResponse.status).toBe(403);
  });

  test('POST /api/rooms cria uma sala', async () => {
    const res = await request(app).post('/api/rooms').set('Authorization', `Bearer ${adminToken}`).send({
      name: nomeDaSala,
      capacity: 10,
      location: 'Bloco A',
    });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe(nomeDaSala);
    expect(res.body.id).toBeDefined();

    salaId = res.body.id;
  });

  test('POST /api/rooms com dados inválidos responde 400', async () => {
    const res = await request(app).post('/api/rooms').set('Authorization', `Bearer ${adminToken}`).send({
      name: '',
      capacity: -1,
      location: '',
    });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ status: 400, message: 'Dados da sala inválidos.' });
    expect(res.body.errors).toEqual(expect.arrayContaining([
      { field: 'name', message: 'Nome é obrigatório.' },
      { field: 'capacity', message: 'Capacidade deve ser um inteiro positivo.' },
      { field: 'location', message: 'Localização é obrigatória.' },
    ]));
    expect(res.body).not.toHaveProperty('issues');
  });

  test('POST /api/rooms com nome repetido responde 409', async () => {
    const res = await request(app).post('/api/rooms').set('Authorization', `Bearer ${adminToken}`).send({
      name: nomeDaSala,
      capacity: 5,
      location: 'Bloco B',
    });

    expect(res.status).toBe(409);
  });

  test('GET /api/rooms lista as salas', async () => {
    const res = await request(app).get('/api/rooms');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('GET /api/rooms/:id busca a sala criada', async () => {
    const res = await request(app).get('/api/rooms/' + salaId);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(salaId);
  });

  test('GET /api/rooms/:id com id que não existe responde 404', async () => {
    const res = await request(app).get('/api/rooms/999999');
    expect(res.status).toBe(404);
  });

  test('GET /api/rooms/:id com id inválido responde 400', async () => {
    const res = await request(app).get('/api/rooms/abc');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ status: 400, message: 'ID de sala inválido.' });
    expect(res.body).not.toHaveProperty('errors');
    expect(res.body).not.toHaveProperty('issues');
  });

  test('PUT /api/rooms/:id atualiza a sala', async () => {
    const res = await request(app).put('/api/rooms/' + salaId).set('Authorization', `Bearer ${adminToken}`).send({
      name: nomeDaSala,
      capacity: 20,
      location: 'Bloco C',
    });

    expect(res.status).toBe(200);
    expect(res.body.capacity).toBe(20);
    expect(res.body.location).toBe('Bloco C');
  });

  test('DELETE /api/rooms/:id remove a sala', async () => {
    const res = await request(app).delete('/api/rooms/' + salaId).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });

  test('DELETE /api/rooms/:id em sala já removida responde 404', async () => {
    const res = await request(app).delete('/api/rooms/' + salaId).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});
