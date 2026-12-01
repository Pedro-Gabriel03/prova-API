const { registrationSchema, loginSchema } = require('./authSchemas');
const { parseSchema } = require('./parseSchema');

function validateRegistration(body = {}) {
  return parseSchema(registrationSchema, body, 'Dados inválidos.');
}

function validateLogin(body = {}) {
  return parseSchema(loginSchema, body, 'Dados inválidos.');
}

module.exports = { validateRegistration, validateLogin };
