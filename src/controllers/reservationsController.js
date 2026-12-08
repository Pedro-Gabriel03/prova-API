const reservations = require('../services/reservationsService');
const { validateReservation, parseReservationId } = require('../validators/reservationValidator');

async function createReservation(req, res) {
  const reservation = await reservations.createReservation(req.auth, validateReservation(req.body));
  res.status(201).json(reservation);
}

async function listReservations(req, res) {
  res.json(await reservations.listReservations(req.auth));
}

async function cancelReservation(req, res) {
  await reservations.cancelReservation(req.auth, parseReservationId(req.params.id));
  res.status(204).end();
}

module.exports = { createReservation, listReservations, cancelReservation };
