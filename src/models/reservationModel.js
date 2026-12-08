const prisma = require('../prisma');

function createIfAvailable(data) {
  return prisma.$transaction(async (tx) => {
    const rooms = await tx.$queryRaw`SELECT id FROM "Room" WHERE id = ${data.roomId} FOR UPDATE`;
    if (rooms.length === 0) return { status: 'missing-room' };

    const conflict = await tx.reservation.findFirst({
      where: { roomId: data.roomId, start: { lt: data.end }, end: { gt: data.start } },
      select: { id: true },
    });
    if (conflict) return { status: 'conflict' };

    const reservation = await tx.reservation.create({ data });
    return { status: 'created', reservation };
  }, { isolationLevel: 'ReadCommitted' });
}

function listByUser(userId) {
  return prisma.reservation.findMany({
    where: { userId },
    orderBy: [{ start: 'asc' }, { id: 'asc' }],
  });
}

function findOwner(id) {
  return prisma.reservation.findUnique({ where: { id }, select: { userId: true } });
}

function deleteReservation(id, userId) {
  const where = userId === undefined ? { id } : { id, userId };
  return prisma.reservation.deleteMany({ where });
}

module.exports = { createIfAvailable, listByUser, findOwner, deleteReservation };
