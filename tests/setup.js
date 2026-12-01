require('dotenv').config();

if (!process.env.DATABASE_URL_TEST) {
  throw new Error('DATABASE_URL_TEST precisa estar configurada para executar os testes.');
}

process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
process.env.JWT_SECRET = process.env.JWT_SECRET;
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
