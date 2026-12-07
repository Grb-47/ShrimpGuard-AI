import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toUser } from '../utils/response.js';

export async function getProfile(req, res) {
  const { rows } = await query(
    `SELECT id, full_name, email, phone, role, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [req.user.id],
  );

  if (rows.length === 0) {
    throw new AppError('Farmer profile not found', 404, 'NOT_FOUND');
  }

  res.json(toUser(rows[0]));
}

export async function updateProfile(req, res) {
  const { fullName, phone } = req.validatedBody;

  const { rows } = await query(
    `UPDATE users
     SET full_name = COALESCE($2, full_name),
         phone = COALESCE($3, phone)
     WHERE id = $1
     RETURNING id, full_name, email, phone, role, created_at, updated_at`,
    [req.user.id, fullName ?? null, phone ?? null],
  );

  if (rows.length === 0) {
    throw new AppError('Farmer profile not found', 404, 'NOT_FOUND');
  }

  res.json(toUser(rows[0]));
}
