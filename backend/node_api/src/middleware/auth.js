import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

const KNOWN_ROLES = new Set(['farmer', 'admin']);

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication token is required', 401, 'UNAUTHORIZED'));
  }

  if (!env.jwtSecret) {
    return next(new AppError('JWT_SECRET is not configured', 500, 'CONFIGURATION_ERROR'));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload || !payload.sub || !KNOWN_ROLES.has(payload.role)) {
      return next(new AppError('Invalid authentication token', 401, 'UNAUTHORIZED'));
    }
    req.user = { id: payload.sub, role: payload.role, email: payload.email };
    return next();
  } catch {
    return next(new AppError('Invalid or expired authentication token', 401, 'UNAUTHORIZED'));
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));
    }
    return next();
  };
}
