import { AppError } from './errorHandler.js';

/**
 * Zod validation middleware factory.
 * @param {import('zod').ZodType} schema - Zod schema to validate against
 * @param {'body' | 'query' | 'params'} [source='body'] - Request property to validate
 */
export const validate = (schema, source = 'body') => {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync(req[source]);
      // Update with validated and transformed/coerced values
      try {
        req[source] = parsed;
      } catch {
        // Express 5 defines req.query with a getter only
        try {
          Object.assign(req[source], parsed);
        } catch {
          // If sealed, define property
          Object.defineProperty(req, source, {
            value: parsed,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      next();
    } catch (error) {
      if (error.issues) {
        const formattedErrors = error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message
        }));
        return next(new AppError('Validation failed', 400, formattedErrors));
      }
      next(error);
    }
  };
};

export default validate;
