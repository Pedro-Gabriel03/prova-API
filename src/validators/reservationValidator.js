const { parseSchema } = require('./parseSchema');
const { reservationSchema, reservationIdSchema } = require('./reservationSchemas');

function validateReservation(body) {
  return parseSchema(reservationSchema, body, 'Dados da reserva inválidos.');
}

function parseReservationId(value) {
  return parseSchema(reservationIdSchema, value, 'ID de reserva inválido.', { includeFieldErrors: false });
}

module.exports = { validateReservation, parseReservationId };
