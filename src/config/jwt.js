const { AppError } = require('../errors');

function jwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new AppError(500, 'JWT_SECRET deve ter ao menos 32 caracteres.');
  }

  return process.env.JWT_SECRET;
}

module.exports = { jwtSecret };
