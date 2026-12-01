const { z } = require('zod');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registrationNameSchema = z
  .string({ error: 'Nome é obrigatório e deve ter até 100 caracteres.' })
  .trim()
  .min(1, { error: 'Nome é obrigatório e deve ter até 100 caracteres.' })
  .max(100, { error: 'Nome é obrigatório e deve ter até 100 caracteres.' });

const emailSchema = z
  .string({ error: 'Informe um e-mail válido.' })
  .trim()
  .toLowerCase()
  .max(254, { error: 'Informe um e-mail válido.' })
  .regex(emailPattern, { error: 'Informe um e-mail válido.' });

const passwordSchema = z
  .string({ error: 'Senha deve ter entre 8 e 36 caracteres.' })
  .min(8, { error: 'Senha deve ter entre 8 e 36 caracteres.' })
  .max(36, { error: 'Senha deve ter entre 8 e 36 caracteres.' });

const registrationSchema = z.object({
  name: registrationNameSchema,
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

module.exports = { registrationSchema, loginSchema };
