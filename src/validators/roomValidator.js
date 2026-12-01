const { roomSchema, roomIdSchema } = require('./roomSchemas');
const { parseSchema } = require('./parseSchema');

function validateRoom(body = {}) {
  return parseSchema(roomSchema, body, 'Dados da sala inválidos.');
}

function parseRoomId(value) {
  return parseSchema(roomIdSchema, value, 'ID de sala inválido.', { includeFieldErrors: false });
}

module.exports = { validateRoom, parseRoomId };
