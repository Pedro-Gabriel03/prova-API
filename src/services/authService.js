const argon2 = require('argon2');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const { jwtSecret } = require('../config/jwt');

async function register({ name, email, password }) {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  return userModel.createUser({ name, email, passwordHash });
}

async function login({ email, password }) {
  const user = await userModel.findUserByEmail(email);
  if (!user || !(await argon2.verify(user.passwordHash, password))) return null;

  const token = jwt.sign(
    { role: user.role },
    jwtSecret(),
    { subject: String(user.id), expiresIn: process.env.JWT_EXPIRES_IN || '1h' },
  );

  return { token, user };
}

module.exports = { register, login };
