import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toPond } from '../utils/response.js';

const SELECT_POND = `SELECT id, farm_id, name, area, area_unit, depth, depth_unit, status, stocking_date, created_at, updated_at`;
const RETURN_POND = `RETURNING id, farm_id, name, area, area_unit, depth, depth_unit, status, stocking_date, created_at, updated_at`;

async function assertFarmOwnership(farmId, userId) {
  const { rowCount } = await query('SELECT 1 FROM farms WHERE id = $1 AND user_id = $2', [
    farmId,
    userId,
  ]);

  if (rowCount === 0) {
    throw new AppError('Farm not found or access denied', 403, 'FORBIDDEN');
  }
}

export async function listPonds(req, res) {
  const { farmId, limit, offset } = req.validatedQuery;

  if (farmId) {
    await assertFarmOwnership(farmId, req.user.id);
  }

  const { rows } = await query(
    `SELECT p.id, p.farm_id, p.name, p.area, p.area_unit, p.depth, p.depth_unit,
            p.status, p.stocking_date, p.created_at, p.updated_at
     FROM ponds p
     JOIN farms f ON f.id = p.farm_id
     WHERE f.user_id = $1
       AND ($2::uuid IS NULL OR p.farm_id = $2)
     ORDER BY p.created_at DESC
     LIMIT $3 OFFSET $4`,
    [req.user.id, farmId ?? null, limit, offset],
  );

  res.json({ items: rows.map(toPond), limit, offset });
}

export async function createPond(req, res) {
  const { farmId, name, area, areaUnit, depth, depthUnit, status, stockingDate } =
    req.validatedBody;

  await assertFarmOwnership(farmId, req.user.id);

  const { rows } = await query(
    `INSERT INTO ponds (farm_id, name, area, area_unit, depth, depth_unit, status, stocking_date)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::pond_status, 'active'), $8)
     ${RETURN_POND}`,
    [
      farmId,
      name,
      area ?? null,
      areaUnit ?? null,
      depth ?? null,
      depthUnit ?? null,
      status ?? null,
      stockingDate ?? null,
    ],
  );

  res.status(201).json(toPond(rows[0]));
}

export async function getPond(req, res) {
  const { rows } = await query(
    `SELECT p.id, p.farm_id, p.name, p.area, p.area_unit, p.depth, p.depth_unit,
            p.status, p.stocking_date, p.created_at, p.updated_at
     FROM ponds p
     JOIN farms f ON f.id = p.farm_id
     WHERE p.id = $1 AND f.user_id = $2`,
    [req.validatedParams.id, req.user.id],
  );

  if (rows.length === 0) {
    throw new AppError('Pond not found', 404, 'NOT_FOUND');
  }

  res.json(toPond(rows[0]));
}

export async function updatePond(req, res) {
  const { name, area, areaUnit, depth, depthUnit, status, stockingDate } = req.validatedBody;

  const { rows } = await query(
    `UPDATE ponds p
     SET name = COALESCE($3, p.name),
         area = COALESCE($4, p.area),
         area_unit = COALESCE($5, p.area_unit),
         depth = COALESCE($6, p.depth),
         depth_unit = COALESCE($7, p.depth_unit),
         status = COALESCE($8::pond_status, p.status),
         stocking_date = COALESCE($9, p.stocking_date)
     WHERE p.id = $1
       AND p.farm_id IN (SELECT id FROM farms WHERE user_id = $2)
     ${RETURN_POND}`,
    [
      req.validatedParams.id,
      req.user.id,
      name ?? null,
      area ?? null,
      areaUnit ?? null,
      depth ?? null,
      depthUnit ?? null,
      status ?? null,
      stockingDate ?? null,
    ],
  );

  if (rows.length === 0) {
    throw new AppError('Pond not found', 404, 'NOT_FOUND');
  }

  res.json(toPond(rows[0]));
}

export async function deletePond(req, res) {
  const { rowCount } = await query(
    `DELETE FROM ponds
     WHERE id = $1
       AND farm_id IN (SELECT id FROM farms WHERE user_id = $2)`,
    [req.validatedParams.id, req.user.id],
  );

  if (rowCount === 0) {
    throw new AppError('Pond not found', 404, 'NOT_FOUND');
  }

  res.status(204).send();
}
