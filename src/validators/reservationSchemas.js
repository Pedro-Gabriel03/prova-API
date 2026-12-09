const { z } = require('zod');

const id = z.number().int().min(1).max(2147483647);
const dateTime = z.iso.datetime({ offset: true, error: 'Informe uma data e hora válidas com fuso horário.' })
  .refine((value) => Number.isFinite(Date.parse(value)), { error: 'Data e hora inválidas.' });

const reservationSchema = z.object({
  roomId: id,
  start: dateTime,
  end: dateTime,
  reason: z.string().trim().min(1, { error: 'Motivo é obrigatório.' }),
}).transform(({ start, end, ...fields }, ctx) => {
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (startDate.getTime() < Date.now()) {
    ctx.addIssue({ code: 'custom', path: ['start'], message: 'O início não pode estar no passado.' });
  }
  if (endDate.getTime() <= startDate.getTime()) {
    ctx.addIssue({ code: 'custom', path: ['end'], message: 'O fim deve ser depois do início.' });
  }
  return { ...fields, start: startDate, end: endDate };
});

const reservationIdSchema = z.string().regex(/^[0-9]+$/).transform(Number).pipe(id);

module.exports = { reservationSchema, reservationIdSchema };
