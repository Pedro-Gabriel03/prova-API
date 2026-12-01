const { AppError } = require('../errors');

function parseSchema(schema, value, message, { includeFieldErrors = true } = {}) {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  if (!includeFieldErrors) throw new AppError(400, message);

  const errorsByField = new Map();
  for (const issue of result.error.issues) {
    const field = issue.path.length ? issue.path.join('.') : 'body';
    if (!errorsByField.has(field)) {
      errorsByField.set(field, { field, message: issue.message });
    }
  }

  throw new AppError(400, message, [...errorsByField.values()]);
}

module.exports = { parseSchema };
