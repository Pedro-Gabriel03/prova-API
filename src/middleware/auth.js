const jwt = require('jsonwebtoken');
const { AppError } = require('../errors');
const { jwtSecret } = require('../config/jwt');

function authenticateToken(req, res, next) {
  const [scheme, token, extra] = (req.get('authorization') || '').split(' ');

  if (scheme !== 'Bearer' || !token || extra) {
    return next(new AppError(401, 'Autenticação necessária.'));
  }

  try {
    const payload = jwt.verify(token, jwtSecret());
    if (!payload.sub || !payload.role) {
      return next(new AppError(401, 'Token inválido ou expirado.'));
    }

    req.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError(401, 'Token inválido ou expirado.'));
  }
}

function requireAdmin(req, res, next) {
  if (req.auth?.role !== 'admin') {
    return next(new AppError(403, 'Acesso restrito a administradores.'));
  }

  return next();
}

module.exports = { authenticateToken, requireAdmin };
