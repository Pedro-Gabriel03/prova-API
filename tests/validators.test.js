const { registrationSchema, loginSchema } = require('../src/validators/authSchemas');
const { roomSchema, roomIdSchema } = require('../src/validators/roomSchemas');
const { validateRegistration, validateLogin } = require('../src/validators/authValidator');
const { validateRoom, parseRoomId } = require('../src/validators/roomValidator');
const { AppError } = require('../src/errors');

function captureError(callback) {
  try {
    callback();
  } catch (error) {
    return error;
  }

  throw new Error('Expected callback to throw.');
}

describe('schemas Zod de autenticação', () => {
  test('normaliza cadastro, preserva senha e remove campos extras', () => {
    const input = {
      name: '  Ana Silva  ',
      email: '  ANA@EXAMPLE.COM  ',
      password: '  Senha-123  ',
      role: 'admin',
    };

    expect(registrationSchema.parse(input)).toEqual({
      name: 'Ana Silva',
      email: 'ana@example.com',
      password: '  Senha-123  ',
    });
  });

  test('mantém o padrão de e-mail atual após normalização', () => {
    const result = registrationSchema.safeParse({
      name: 'Ana',
      email: ' A@B.C ',
      password: '12345678',
    });

    expect(result.success).toBe(true);
    expect(result.data.email).toBe('a@b.c');
  });

  test('aceita limites inclusivos de nome, e-mail e senha', () => {
    const email = `${'a'.repeat(250)}@b.c`;
    const result = registrationSchema.safeParse({
      name: 'a'.repeat(100),
      email,
      password: 'x'.repeat(36),
    });

    expect(email).toHaveLength(254);
    expect(result.success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.c', password: 'x'.repeat(8) }).success).toBe(true);
  });

  test('login normaliza e-mail, não altera senha nem inclui campos extras', () => {
    expect(loginSchema.parse({
      email: ' USER@EXAMPLE.COM ',
      password: '  Senha-123  ',
      role: 'admin',
    })).toEqual({
      email: 'user@example.com',
      password: '  Senha-123  ',
    });
  });

  test.each([
    [{ name: ' ', email: 'ana@example.com', password: 'Senha-123' }, 'name', 'Nome é obrigatório e deve ter até 100 caracteres.'],
    [{ name: 'a'.repeat(101), email: 'ana@example.com', password: 'Senha-123' }, 'name', 'Nome é obrigatório e deve ter até 100 caracteres.'],
    [{ name: 12, email: 'ana@example.com', password: 'Senha-123' }, 'name', 'Nome é obrigatório e deve ter até 100 caracteres.'],
    [{ name: 'Ana', email: 'email-inválido', password: 'Senha-123' }, 'email', 'Informe um e-mail válido.'],
    [{ name: 'Ana', email: 12, password: 'Senha-123' }, 'email', 'Informe um e-mail válido.'],
    [{ name: 'Ana', email: `${'a'.repeat(251)}@b.c`, password: 'Senha-123' }, 'email', 'Informe um e-mail válido.'],
    [{ name: 'Ana', email: 'ana@example.com', password: 'curta' }, 'password', 'Senha deve ter entre 8 e 36 caracteres.'],
    [{ name: 'Ana', email: 'ana@example.com', password: 12345678 }, 'password', 'Senha deve ter entre 8 e 36 caracteres.'],
    [{ name: 'Ana', email: 'ana@example.com', password: 'x'.repeat(37) }, 'password', 'Senha deve ter entre 8 e 36 caracteres.'],
  ])('rejeita cadastro inválido em %s', (input, field, message) => {
    const result = registrationSchema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: [field], message }),
    ]));
  });
});

describe('schemas Zod de salas', () => {
  test('apara campos de texto e remove propriedades não reconhecidas', () => {
    expect(roomSchema.parse({
      name: '  Laboratório A  ',
      capacity: 12,
      location: '  Bloco B  ',
      extra: 'ignorado',
    })).toEqual({
      name: 'Laboratório A',
      capacity: 12,
      location: 'Bloco B',
    });
  });

  test.each(['12', 1.5, 0, -1])('rejeita capacidade inválida %s sem coerção', (capacity) => {
    const result = roomSchema.safeParse({ name: 'Sala', capacity, location: 'Bloco A' });

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({
        path: ['capacity'],
        message: 'Capacidade deve ser um inteiro positivo.',
      }),
    ]));
  });

  test('rejeita nome e localização vazios ou somente com espaços', () => {
    const result = roomSchema.safeParse({ name: '  ', capacity: 4, location: '' });

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: ['name'], message: 'Nome é obrigatório.' }),
      expect.objectContaining({ path: ['location'], message: 'Localização é obrigatória.' }),
    ]));
  });

  test.each([
    [{ name: 12, capacity: 4, location: 'Bloco A' }, 'name', 'Nome é obrigatório.'],
    [{ name: 'Sala', capacity: 4, location: null }, 'location', 'Localização é obrigatória.'],
  ])('rejeita tipos inválidos para campos de sala', (input, field, message) => {
    const result = roomSchema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: [field], message }),
    ]));
  });

  test('exige todos os campos de sala também para atualização', () => {
    const result = roomSchema.safeParse({ name: 'Sala', capacity: 4 });

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: ['location'], message: 'Localização é obrigatória.' }),
    ]));
  });

  test('converte ID de rota para inteiro positivo', () => {
    expect(roomIdSchema.parse('12')).toBe(12);
    expect(parseRoomId('12')).toBe(12);
  });

  test.each(['abc', '0', '-1', '1.5'])('rejeita ID inválido %s sem expor issue do Zod', (id) => {
    const result = roomIdSchema.safeParse(id);
    const error = captureError(() => parseRoomId(id));

    expect(result.success).toBe(false);
    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('ID de sala inválido.');
    expect(error.errors).toBeUndefined();
  });
});

describe('adaptação das falhas Zod para AppError', () => {
  test('mantém a resposta pública de validação do cadastro', () => {
    const error = captureError(() => validateRegistration({
      name: '',
      email: 'inválido',
      password: 'curta',
    }));

    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Dados inválidos.');
    expect(error.errors).toEqual(expect.arrayContaining([
      { field: 'name', message: 'Nome é obrigatório e deve ter até 100 caracteres.' },
      { field: 'email', message: 'Informe um e-mail válido.' },
      { field: 'password', message: 'Senha deve ter entre 8 e 36 caracteres.' },
    ]));
  });

  test('mantém a resposta pública de validação da sala', () => {
    const error = captureError(() => validateRoom({ name: '', capacity: '3', location: '' }));

    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Dados da sala inválidos.');
    expect(error.errors).toEqual(expect.arrayContaining([
      { field: 'name', message: 'Nome é obrigatório.' },
      { field: 'capacity', message: 'Capacidade deve ser um inteiro positivo.' },
      { field: 'location', message: 'Localização é obrigatória.' },
    ]));
  });

  test('converte corpo nulo em erro de validação em vez de TypeError', () => {
    const error = captureError(() => validateLogin(null));

    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Dados inválidos.');
    expect(error.errors[0].field).toBe('body');
  });
});
