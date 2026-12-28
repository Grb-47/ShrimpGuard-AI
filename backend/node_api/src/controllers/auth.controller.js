import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { toUser } from '../utils/response.js';

export async function register(req, res) {
  const { fullName, email, phone, password } = req.validatedBody;
  const normalizedEmail = email.toLowerCase();

  const existing = await query('SELECT id FROM users WHERE lower(email) = $1', [normalizedEmail]);
  if (existing.rowCount > 0) {
    throw new AppError('An account with this email already exists', 409, 'CONFLICT');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'farmer')
     RETURNING id, full_name, email, phone, role, created_at, updated_at`,
    [fullName, normalizedEmail, phone ?? null, passwordHash],
  );

  res.status(201).json(toUser(rows[0]));
}

export async function login(req, res) {
  const { email, password } = req.validatedBody;

  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured', 500, 'CONFIGURATION_ERROR');
  }

  const { rows } = await query(
    `SELECT id, full_name, email, phone, password_hash, role, created_at, updated_at
     FROM users
     WHERE lower(email) = $1`,
    [email.toLowerCase()],
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password', 401, 'UNAUTHORIZED');
  }

  const passwordMatches = await bcrypt.compare(password, rows[0].password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401, 'UNAUTHORIZED');
  }

  const user = toUser(rows[0]);
  const token = jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );

  res.json({ token, tokenType: 'Bearer', user });
}
