const { AppError } = require('../errors');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCredentials(body, { registration }) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  const result = {};

  if (registration) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name || name.length > 100) {
      errors.push({ field: 'name', message: 'Nome é obrigatório e deve ter até 100 caracteres.' });
    } else {
      result.name = name;
    }
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (email.length > 254 || !emailPattern.test(email)) {
    errors.push({ field: 'email', message: 'Informe um e-mail válido.' });
  } else {
    result.email = email;
  }

  const password = input.password;
  if (typeof password !== 'string' || password.length < 8 || password.length > 36) {
    errors.push({ field: 'password', message: 'Senha deve ter entre 8 e 36 caracteres.' });
  } else {
    result.password = password;
  }

  if (errors.length) throw new AppError(400, 'Dados inválidos.', errors);
  return result;
}

function validateRegistration(body = {}) {
  return validateCredentials(body, { registration: true });
}

function validateLogin(body = {}) {
  return validateCredentials(body, { registration: false });
}

module.exports = { validateRegistration, validateLogin };
