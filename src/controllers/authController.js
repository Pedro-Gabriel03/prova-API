const authService = require('../services/authService');
const userModel = require('../models/userModel');
const { validateRegistration, validateLogin } = require('../validators/authValidator');
const { toPublicUser } = require('../views/userView');
const { AppError } = require('../errors');

async function register(req, res) {
  const input = validateRegistration(req.body);
  let user;

  try {
    user = await authService.register(input);
  } catch (error) {
    if (error.code === 'P2002') throw new AppError(409, 'E-mail já cadastrado.');
    throw error;
  }

  res.status(201).json(toPublicUser(user));
}

async function login(req, res) {
  const credentials = validateLogin(req.body);
  const result = await authService.login(credentials);
  if (!result) throw new AppError(401, 'E-mail ou senha inválidos.');

  res.json({ token: result.token, user: toPublicUser(result.user) });
}

async function getCurrentUser(req, res) {
  const id = Number(req.auth.userId);
  if (!Number.isInteger(id) || id < 1) throw new AppError(401, 'Token inválido ou expirado.');

  const user = await userModel.findPublicUserById(id);
  if (!user) throw new AppError(401, 'Token inválido ou expirado.');

  res.json(toPublicUser(user));
}

module.exports = { register, login, getCurrentUser };
