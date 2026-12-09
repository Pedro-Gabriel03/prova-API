const request = require('supertest');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const app = require('../src/app');
const prisma = require('../src/prisma');

const endpoint = '/api/reservations';
const token = (user) => jwt.sign({ sub: String(user.id), role: user.role }, process.env.JWT_SECRET);
const auth = (req, user) => req.set('Authorization', 'Bearer ' + token(user));
let owner, other, admin, room, otherRoom, start;

function date(minutes, base = start) {
  return new Date(base + minutes * 60000).toISOString();
}

function payload(changes = {}) {
  return { roomId: room.id, start: date(0), end: date(60), reason: 'Estudar', ...changes };
}

const create = (data, user = owner) => auth(request(app).post(endpoint), user).send(data);
const list = (user = owner) => auth(request(app).get(endpoint), user);
const cancel = (id, user = owner) => auth(request(app).delete(endpoint + '/' + id), user);

beforeAll(async () => {
  const user = (role) => prisma.user.create({
    data: { name: role, email: randomUUID() + '@reservas.test', passwordHash: 'not-used', role },
  });
  const newRoom = () => prisma.room.create({
    data: { name: randomUUID(), capacity: 6, location: 'Bloco A' },
  });
  [owner, other, admin, room, otherRoom] = await Promise.all([
    user('user'), user('user'), user('admin'), newRoom(), newRoom(),
  ]);
});

beforeEach(() => {
  start = Date.now() + 2 * 86400000;
});

afterEach(async () => {
  await prisma.reservation.deleteMany({ where: { roomId: { in: [room?.id, otherRoom?.id].filter(Boolean) } } });
});

afterAll(async () => {
  try {
    await prisma.room.deleteMany({ where: { id: { in: [room?.id, otherRoom?.id].filter(Boolean) } } });
    await prisma.user.deleteMany({ where: { id: { in: [owner?.id, other?.id, admin?.id].filter(Boolean) } } });
  } finally {
    await prisma.$disconnect();
  }
});

test('cria com o usuário do token e devolve somente os campos da reserva', async () => {
  const res = await create(payload({ userId: other.id, reason: '  Estudar  ' }));
  expect(res.status).toBe(201);
  expect(res.body).toEqual({ ...payload(), userId: owner.id, id: expect.any(Number) });
});

test('exige token de conta existente para cadastrar', async () => {
  expect((await request(app).post(endpoint).send(payload())).status).toBe(401);
  expect((await create(payload(), { id: 2147483647, role: 'user' })).status).toBe(401);
});

test.each([
  ['motivo em branco', () => ({ reason: '  ' }), 'reason'],
  ['ID grande demais', () => ({ roomId: 2147483648 }), 'roomId'],
  ['data sem fuso', () => ({ start: date(0).slice(0, -1) }), 'start'],
  ['data impossível', () => ({ start: '2030-02-30T10:00:00Z' }), 'start'],
  ['horário passado', () => ({ start: '2000-01-01T10:00:00Z' }), 'start'],
  ['fim igual ao início', () => ({ end: date(0) }), 'end'],
  ['fim antes do início', () => ({ end: date(-15) }), 'end'],
])('rejeita %s', async (_, changes, field) => {
  const res = await create(payload(changes()));
  expect(res.status).toBe(400);
  expect(res.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
});

test('retorna 404 quando a sala não existe', async () => {
  expect((await create(payload({ roomId: 2147483647 }))).status).toBe(404);
});

test('bloqueia sobreposição e aceita horários consecutivos e salas diferentes', async () => {
  expect((await create(payload())).status).toBe(201);
  expect((await create(payload({ start: date(30), end: date(90) }), other)).status).toBe(409);
  expect((await create(payload({ start: date(-30), end: date(90) }), other)).status).toBe(409);
  const offset = (minutes) => date(minutes - 180).replace('Z', '-03:00');
  expect((await create(payload({ start: offset(0), end: offset(60) }))).status).toBe(409);
  expect((await create(payload({ start: date(60), end: date(120) }))).status).toBe(201);
  expect((await create(payload({ roomId: otherRoom.id }))).status).toBe(201);
});

test('confirma só um de dois pedidos simultâneos para a mesma sala e horário', async () => {
  const results = await Promise.all([create(payload()), create(payload(), other)]);
  expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  expect(await prisma.reservation.count({ where: { roomId: room.id } })).toBe(1);
});
