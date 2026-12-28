import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toFarm } from '../utils/response.js';

const SELECT_FARM = `SELECT id, user_id, name, location_area, area, area_unit, created_at, updated_at`;
const RETURN_FARM = `RETURNING id, user_id, name, location_area, area, area_unit, created_at, updated_at`;

export async function listFarms(req, res) {
  const { limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `${SELECT_FARM}
     FROM farms
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [req.user.id, limit, offset],
  );

  res.json({ items: rows.map(toFarm), limit, offset });
}

export async function createFarm(req, res) {
  const { name, locationArea, area, areaUnit } = req.validatedBody;

  const { rows } = await query(
    `INSERT INTO farms (user_id, name, location_area, area, area_unit)
     VALUES ($1, $2, $3, $4, $5)
     ${RETURN_FARM}`,
    [req.user.id, name, locationArea ?? null, area ?? null, areaUnit ?? null],
  );

  res.status(201).json(toFarm(rows[0]));
}

export async function getFarm(req, res) {
  const { rows } = await query(
    `${SELECT_FARM}
     FROM farms
     WHERE id = $1 AND user_id = $2`,
    [req.validatedParams.id, req.user.id],
  );

  if (rows.length === 0) {
    throw new AppError('Farm not found', 404, 'NOT_FOUND');
  }

  res.json(toFarm(rows[0]));
}

export async function updateFarm(req, res) {
  const { name, locationArea, area, areaUnit } = req.validatedBody;

  const { rows } = await query(
    `UPDATE farms
     SET name = COALESCE($3, name),
         location_area = COALESCE($4, location_area),
         area = COALESCE($5, area),
         area_unit = COALESCE($6, area_unit)
     WHERE id = $1 AND user_id = $2
     ${RETURN_FARM}`,
    [
      req.validatedParams.id,
      req.user.id,
      name ?? null,
      locationArea ?? null,
      area ?? null,
      areaUnit ?? null,
    ],
  );

  if (rows.length === 0) {
    throw new AppError('Farm not found', 404, 'NOT_FOUND');
  }

  res.json(toFarm(rows[0]));
}

export async function deleteFarm(req, res) {
  const { rowCount } = await query('DELETE FROM farms WHERE id = $1 AND user_id = $2', [
    req.validatedParams.id,
    req.user.id,
  ]);

  if (rowCount === 0) {
    throw new AppError('Farm not found', 404, 'NOT_FOUND');
  }

  res.status(204).send();
}
