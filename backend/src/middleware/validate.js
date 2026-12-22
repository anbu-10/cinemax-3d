import { ApiError } from '../utils/apiError.js';

export const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    const formatted = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new ApiError(400, formatted[0]?.message || 'Validation failed', 'VALIDATION_ERROR', formatted));
  }
  req[target] = result.data;
  next();
};
