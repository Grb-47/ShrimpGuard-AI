import { ZodError } from 'zod';

const STATUS_CODES = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_ERROR',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
  502: 'BAD_GATEWAY',
  503: 'SERVICE_UNAVAILABLE',
  504: 'GATEWAY_TIMEOUT',
};

export class AppError extends Error {
  constructor(message, statusCode = 500, code = undefined, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

function zodDetails(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

function postgresError(error) {
  switch (error.code) {
    case '23505':
      return { statusCode: 409, code: 'CONFLICT', message: 'A record with these values already exists' };
    case '23503':
      return {
        statusCode: 400,
        code: 'INVALID_REFERENCE',
        message: 'A referenced record does not exist',
      };
    case '23502':
      return {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'A required value is missing',
      };
    case '22P02':
      return { statusCode: 400, code: 'VALIDATION_ERROR', message: 'A value has an invalid format' };
    case '22003':
      return { statusCode: 400, code: 'VALIDATION_ERROR', message: 'A numeric value is out of range' };
    default:
      return null;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `No route for ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(error, req, res, _next) {
  const isProduction = process.env.NODE_ENV === 'production';
  let statusCode = error.statusCode || 500;
  let code = error.code || STATUS_CODES[statusCode] || 'ERROR';
  let message = error.message;
  let details = error.details;

  if (error instanceof ZodError) {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed';
    details = zodDetails(error);
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON';
  } else if (!error.statusCode && error.code && typeof error.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code)) {
    const mapped = postgresError(error);
    if (mapped) {
      statusCode = mapped.statusCode;
      code = mapped.code;
      message = mapped.message;
    }
  }

  if (statusCode >= 500) {
    console.error('[error]', error);
    if (isProduction) {
      message = 'Internal server error';
    }
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  });
}
