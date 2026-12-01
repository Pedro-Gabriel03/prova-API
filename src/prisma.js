require('dotenv').config();
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../generated/prisma');

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL não está configurada.');

const adapter = new PrismaPg({ connectionString });

module.exports = new PrismaClient({ adapter });
