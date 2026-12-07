import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toManualReading } from '../utils/response.js';

export async function listManualReadings(req, res) {
  const { pondId, parameter, from, to, limit, offset } = req.validatedQuery;

  const { rowCount } = await query(
    `SELECT 1
     FROM ponds p
     JOIN farms f ON f.id = p.farm_id
     WHERE p.id = $1 AND f.user_id = $2`,
    [pondId, req.user.id],
  );

  if (rowCount === 0) {
    throw new AppError('Pond not found or access denied', 403, 'FORBIDDEN');
  }

  const { rows } = await query(
    `SELECT id, pond_id, recorded_by, parameter, value, unit, test_kit_name, notes,
            recorded_at, created_at
     FROM manual_test_readings
     WHERE pond_id = $1
       AND ($2::text IS NULL OR parameter = $2)
       AND ($3::timestamptz IS NULL OR recorded_at >= $3)
       AND ($4::timestamptz IS NULL OR recorded_at <= $4)
     ORDER BY recorded_at ASC
     LIMIT $5 OFFSET $6`,
    [pondId, parameter ?? null, from ?? null, to ?? null, limit, offset],
  );

  res.json({ items: rows.map(toManualReading), limit, offset });
}
