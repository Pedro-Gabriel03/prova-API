const prisma = require('../prisma');

const publicUserFields = { id: true, name: true, email: true, role: true };

function createUser(data) {
  return prisma.user.create({ data, select: publicUserFields });
}

function findUserByEmail(email) {
  return prisma.user.findUnique({ where: { email } });
}

function findPublicUserById(id) {
  return prisma.user.findUnique({ where: { id }, select: publicUserFields });
}

module.exports = { createUser, findUserByEmail, findPublicUserById };
