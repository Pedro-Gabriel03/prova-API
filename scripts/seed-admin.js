require('dotenv').config();

const argon2 = require('argon2');
const { registrationSchema } = require('../src/validators/authSchemas');

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('O seed de administrador só pode ser usado fora de produção.');
  }

  const { name, email, password } = registrationSchema.parse({
    name: process.env.ADMIN_NAME || 'Administrador',
    email: process.env.ADMIN_EMAIL || 'admin@local.test',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  });
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const prisma = require('../src/prisma');

  try {
    const admin = await prisma.user.upsert({
      where: { email },
      update: { name, passwordHash, role: 'admin' },
      create: { name, email, passwordHash, role: 'admin' },
      select: { email: true },
    });

    console.log(`Administrador local pronto: ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error('Falha ao criar administrador. Confira a configuração do banco e as variáveis ADMIN_*.');
  process.exitCode = 1;
});
