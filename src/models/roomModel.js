const prisma = require('../prisma');

function listRooms() {
  return prisma.room.findMany({ orderBy: { id: 'asc' } });
}

function findRoomById(id) {
  return prisma.room.findUnique({ where: { id } });
}

function createRoom(data) {
  return prisma.room.create({ data });
}

function updateRoom(id, data) {
  return prisma.room.update({ where: { id }, data });
}

function deleteRoom(id) {
  return prisma.room.delete({ where: { id } });
}

module.exports = { listRooms, findRoomById, createRoom, updateRoom, deleteRoom };
