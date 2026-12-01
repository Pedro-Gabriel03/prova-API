const { z } = require('zod');

const roomSchema = z.object({
  name: z
    .string({ error: 'Nome é obrigatório.' })
    .trim()
    .min(1, { error: 'Nome é obrigatório.' }),
  capacity: z
    .number({ error: 'Capacidade deve ser um inteiro positivo.' })
    .int({ error: 'Capacidade deve ser um inteiro positivo.' })
    .positive({ error: 'Capacidade deve ser um inteiro positivo.' }),
  location: z
    .string({ error: 'Localização é obrigatória.' })
    .trim()
    .min(1, { error: 'Localização é obrigatória.' }),
});

const roomIdSchema = z
  .coerce
  .number({ error: 'ID de sala inválido.' })
  .int({ error: 'ID de sala inválido.' })
  .positive({ error: 'ID de sala inválido.' });

module.exports = { roomSchema, roomIdSchema };
