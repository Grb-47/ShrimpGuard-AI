import { query, withTransaction } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toManualReading, toSensorReading } from '../utils/response.js';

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

async function assertDeviceOwnership(deviceId, userId) {
  const { rows } = await query(
    `SELECT d.id
     FROM devices d
     JOIN ponds p ON p.id = d.pond_id
     JOIN farms f ON f.id = p.farm_id
     WHERE d.id = $1 AND f.user_id = $2`,
    [deviceId, userId],
  );

  if (rows.length === 0) {
    throw new AppError('Device not found or access denied', 403, 'FORBIDDEN');
  }
}

async function loadDeviceSensors(deviceId, parameters) {
  const { rows } = await query(
    `SELECT id, sensor_type, unit
     FROM sensors
     WHERE device_id = $1
       AND is_active = TRUE
       AND sensor_type = ANY($2::sensor_type[])`,
    [deviceId, parameters],
  );

  const byParameter = new Map(rows.map((row) => [row.sensor_type, row]));
  const missing = parameters.filter((parameter) => !byParameter.has(parameter));

  if (missing.length > 0) {
    throw new AppError(
      `No active sensor is registered for: ${missing.join(', ')}`,
      400,
      'VALIDATION_ERROR',
    );
  }

  return byParameter;
}

export async function ingestSensorReadings(req, res) {
  const { deviceId, qualityFlag, values } = req.validatedBody;

  await assertDeviceOwnership(deviceId, req.user.id);

  const parameters = [...new Set(values.map((entry) => entry.parameter))];
  const sensors = await loadDeviceSensors(deviceId, parameters);

  const inserted = await withTransaction(async (client) => {
    const results = [];
    for (const entry of values) {
      const sensor = sensors.get(entry.parameter);
      const { rows } = await client.query(
        `INSERT INTO sensor_readings (sensor_id, value, quality_flag, recorded_at)
         VALUES ($1, $2, $3, $4)
         RETURNING id, sensor_id, value, quality_flag, recorded_at, created_at`,
        [sensor.id, entry.value, qualityFlag, entry.recordedAt],
      );
      results.push(
        toSensorReading(rows[0], {
          parameter: entry.parameter,
          unit: sensor.unit,
          qualityFlag,
          sensorId: sensor.id,
        }),
      );
    }

    await client.query(
      `UPDATE devices
       SET last_seen_at = GREATEST(COALESCE(last_seen_at, $2), $2),
           status = 'online'
       WHERE id = $1`,
      [deviceId, values[0].recordedAt],
    );

    return results;
  });

  res.status(201).json({ items: inserted });
}

export async function getReadingHistory(req, res) {
  const { pondId, parameter, from, to, limit, offset } = req.validatedQuery;

  await assertPondOwnership(pondId, req.user.id);

  const { rows } = await query(
    `SELECT sr.id, s.id AS sensor_id, s.sensor_type AS parameter, sr.value, s.unit,
            sr.quality_flag, sr.recorded_at
     FROM sensor_readings sr
     JOIN sensors s ON s.id = sr.sensor_id
     JOIN devices d ON d.id = s.device_id
     WHERE d.pond_id = $1
       AND s.sensor_type <> 'turbidity'
       AND ($2::sensor_type IS NULL OR s.sensor_type = $2)
       AND ($3::timestamptz IS NULL OR sr.recorded_at >= $3)
       AND ($4::timestamptz IS NULL OR sr.recorded_at <= $4)
     ORDER BY sr.recorded_at ASC
     LIMIT $5 OFFSET $6`,
    [pondId, parameter ?? null, from ?? null, to ?? null, limit, offset],
  );

  res.json({ items: rows.map((row) => toSensorReading(row)), limit, offset });
}

export async function createManualReading(req, res) {
  const { pondId, parameter, value, unit, testKitName, notes, recordedAt } = req.validatedBody;

  await assertPondOwnership(pondId, req.user.id);

  const { rows } = await query(
    `INSERT INTO manual_test_readings
       (pond_id, recorded_by, parameter, value, unit, test_kit_name, notes, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, NOW()))
     RETURNING id, pond_id, recorded_by, parameter, value, unit, test_kit_name, notes,
               recorded_at, created_at`,
    [
      pondId,
      req.user.id,
      parameter,
      value,
      unit,
      testKitName ?? null,
      notes ?? null,
      recordedAt ?? null,
    ],
  );

  res.status(201).json(toManualReading(rows[0]));
}
