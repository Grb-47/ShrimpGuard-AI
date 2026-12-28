import { query, withTransaction } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toDevice } from '../utils/response.js';

const SENSOR_TYPES = ['ph', 'dissolved_oxygen', 'temperature', 'salinity'];

const SELECT_DEVICE = `SELECT id, pond_id, device_serial, name, status, last_seen_at, created_at, updated_at`;
const RETURN_DEVICE = `RETURNING id, pond_id, device_serial, name, status, last_seen_at, created_at, updated_at`;

async function assertPondOwnership(pondId, userId) {
  const { rowCount } = await query(
    `SELECT 1
     FROM ponds p
     JOIN farms f ON f.id = p.farm_id
     WHERE p.id = $1 AND f.user_id = $2`,
    [pondId, userId],
  );

  if (rowCount === 0) {
    throw new AppError('Pond not found or access denied', 403, 'FORBIDDEN');
  }
}

export async function listDevices(req, res) {
  const { pondId, limit, offset } = req.validatedQuery;

  if (pondId) {
    await assertPondOwnership(pondId, req.user.id);
  }

  const { rows } = await query(
    `SELECT d.id, d.pond_id, d.device_serial, d.name, d.status, d.last_seen_at,
            d.created_at, d.updated_at
     FROM devices d
     JOIN ponds p ON p.id = d.pond_id
     JOIN farms f ON f.id = p.farm_id
     WHERE f.user_id = $1
       AND ($2::uuid IS NULL OR d.pond_id = $2)
     ORDER BY d.created_at DESC
     LIMIT $3 OFFSET $4`,
    [req.user.id, pondId ?? null, limit, offset],
  );

  res.json({ items: rows.map(toDevice), limit, offset });
}

export async function registerDevice(req, res) {
  const { pondId, deviceSerial, name } = req.validatedBody;

  await assertPondOwnership(pondId, req.user.id);

  const device = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO devices (pond_id, device_serial, name)
       VALUES ($1, $2, $3)
       ${RETURN_DEVICE}`,
      [pondId, deviceSerial, name ?? null],
    );

    for (const sensorType of SENSOR_TYPES) {
      await client.query(
        `INSERT INTO sensors (device_id, sensor_type)
         VALUES ($1, $2)
         ON CONFLICT (device_id, sensor_type) DO NOTHING`,
        [rows[0].id, sensorType],
      );
    }

    return rows[0];
  });

  res.status(201).json(toDevice(device));
}

export async function getDevice(req, res) {
  const { rows } = await query(
    `SELECT d.id, d.pond_id, d.device_serial, d.name, d.status, d.last_seen_at,
            d.created_at, d.updated_at
     FROM devices d
     JOIN ponds p ON p.id = d.pond_id
     JOIN farms f ON f.id = p.farm_id
     WHERE d.id = $1 AND f.user_id = $2`,
    [req.validatedParams.id, req.user.id],
  );

  if (rows.length === 0) {
    throw new AppError('Device not found', 404, 'NOT_FOUND');
  }

  res.json(toDevice(rows[0]));
}
