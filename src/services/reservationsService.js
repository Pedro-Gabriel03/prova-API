const { AppError } = require('../errors');
const reservations = require('../models/reservationModel');
const users = require('../models/userModel');

async function getActor(auth) {
  const subject = auth.userId;
  if (typeof subject !== 'string' || !/^[1-9][0-9]*$/.test(subject) || Number(subject) > 2147483647) {
    throw new AppError(401, 'Usuário autenticado não encontrado.');
  }
  const actor = await users.findPublicUserById(Number(subject));
  if (!actor) throw new AppError(401, 'Usuário autenticado não encontrado.');
  return actor;
}

async function createReservation(auth, input) {
  const { id: userId } = await getActor(auth);
  let result;
  try {
    result = await reservations.createIfAvailable({ ...input, userId });
  } catch (error) {
    if (error.code === 'P2003' && !(await users.findPublicUserById(userId))) {
      throw new AppError(401, 'Usuário autenticado não encontrado.');
    }
    throw error;
  }
  if (result.status === 'missing-room') throw new AppError(404, 'Sala não encontrada.');
  if (result.status === 'conflict') throw new AppError(409, 'A sala já está reservada nesse horário.');
  return result.reservation;
}

async function listReservations(auth) {
  const { id } = await getActor(auth);
  return reservations.listByUser(id);
}

async function cancelReservation(auth, id) {
  const actor = await getActor(auth);
  const reservation = await reservations.findOwner(id);
  if (!reservation) throw new AppError(404, 'Reserva não encontrada.');

  const isAdmin = actor.role === 'admin';
  if (!isAdmin && reservation.userId !== actor.id) {
    throw new AppError(403, 'Você não pode cancelar esta reserva.');
  }

  const { count } = await reservations.deleteReservation(id, isAdmin ? undefined : actor.id);
  if (count === 0) throw new AppError(404, 'Reserva não encontrada.');
}

module.exports = { createReservation, listReservations, cancelReservation };
