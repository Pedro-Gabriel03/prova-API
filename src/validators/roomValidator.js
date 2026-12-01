const { AppError } = require('../errors');

function validateRoom(body = {}) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const capacity = input.capacity;

  if (!name) errors.push({ field: 'name', message: 'Nome é obrigatório.' });
  if (!Number.isInteger(capacity) || capacity < 1) {
    errors.push({ field: 'capacity', message: 'Capacidade deve ser um inteiro positivo.' });
  }
  if (!location) errors.push({ field: 'location', message: 'Localização é obrigatória.' });

  if (errors.length) throw new AppError(400, 'Dados da sala inválidos.', errors);
  return { name, capacity, location };
}

function parseRoomId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de sala inválido.');
  return id;
}

module.exports = { validateRoom, parseRoomId };
