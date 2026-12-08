jest.mock('../src/prisma', () => ({
  user: { findUnique: jest.fn() },
  reservation: { findMany: jest.fn(), findUnique: jest.fn(), deleteMany: jest.fn() },
  $transaction: jest.fn(),
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/prisma');

const path = '/api/reservations';
const jwtSecret = 'reservations-unit-test-secret-at-least-32-characters';
const token = jwt.sign({ role: 'user' }, jwtSecret, { subject: '42' });
const adminToken = jwt.sign({ role: 'admin' }, jwtSecret, { subject: '44' });
let tx, payload;

beforeEach(() => {
  jest.resetAllMocks();
  process.env.JWT_SECRET = jwtSecret;
  prisma.user.findUnique.mockImplementation(({ where }) => ({ id: where.id, role: where.id === 44 ? 'admin' : 'user' }));
  payload = {
    roomId: 7,
    start: new Date(Date.now() + 86400000).toISOString(),
    end: new Date(Date.now() + 90000000).toISOString(),
    reason: 'Reunião',
  };
  tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: 7 }]),
    reservation: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(({ data }) => ({ id: 5, ...data })),
    },
  };
  prisma.$transaction.mockImplementation((callback) => callback(tx));
});

const bearer = (req, value = token) => req.set('Authorization', 'Bearer ' + value);

test('cadastra a reserva para o usuário do token, com datas normalizadas', async () => {
  const res = await bearer(request(app).post(path)).send({ ...payload, userId: 90 });
  expect(res.status).toBe(201);
  expect(res.body).toEqual({ id: 5, userId: 42, ...payload });
  expect(tx.reservation.findFirst).toHaveBeenCalledWith({
    where: { roomId: 7, start: { lt: new Date(payload.end) }, end: { gt: new Date(payload.start) } },
    select: { id: true },
  });
  expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(tx.reservation.findFirst.mock.invocationCallOrder[0]);
});

test('devolve conflito sem inserir quando já existe reserva sobreposta', async () => {
  tx.reservation.findFirst.mockResolvedValue({ id: 99 });
  expect((await bearer(request(app).post(path)).send(payload)).status).toBe(409);
  expect(tx.reservation.create).not.toHaveBeenCalled();
});

test('rejeita horário inválido antes de abrir transação', async () => {
  const res = await bearer(request(app).post(path)).send({ ...payload, end: payload.start });
  expect(res.status).toBe(400);
  expect(res.body.errors).toEqual([expect.objectContaining({ field: 'end' })]);
  expect(prisma.$transaction).not.toHaveBeenCalled();
});

test('lista apenas reservas do ator mesmo com userId na query', async () => {
  prisma.reservation.findMany.mockResolvedValue([]);
  const res = await bearer(request(app).get(path).query({ userId: 7 }));
  expect(res.status).toBe(200);
  expect(res.body).toEqual([]);
  expect(prisma.reservation.findMany).toHaveBeenCalledWith({
    where: { userId: 42 }, orderBy: [{ start: 'asc' }, { id: 'asc' }],
  });
});

test('bloqueia terceiro e deixa admin cancelar', async () => {
  prisma.reservation.findUnique.mockResolvedValue({ userId: 99 });
  expect((await bearer(request(app).delete(path + '/5'))).status).toBe(403);
  expect(prisma.reservation.deleteMany).not.toHaveBeenCalled();
  prisma.reservation.deleteMany.mockResolvedValue({ count: 1 });
  expect((await bearer(request(app).delete(path + '/5'), adminToken)).status).toBe(204);
  expect(prisma.reservation.deleteMany).toHaveBeenCalledWith({ where: { id: 5 } });
});
