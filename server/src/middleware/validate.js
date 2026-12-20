import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req[source] against a zod schema. On success the parsed (coerced, trimmed)
 * value replaces the raw input, so controllers only ever see clean data.
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.') || source,
      message: i.message,
    }));
    return next(ApiError.badRequest('Validation failed', details));
  }
  // req.query is a getter in Express 5; define a property so it works on 4 and 5.
  Object.defineProperty(req, source === 'query' ? 'validatedQuery' : source, {
    value: result.data,
    writable: true,
    configurable: true,
    enumerable: true,
  });
  next();
};
