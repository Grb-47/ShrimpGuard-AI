import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getMonitoringSummary(req, res) {
  const { rows } = await query(
    `SELECT
       (SELECT count(*) FROM farms) AS farms,
       (SELECT count(*) FROM ponds) AS ponds,
       (SELECT count(*) FROM devices) AS devices,
       (SELECT count(*) FROM sensor_readings) AS sensor_readings,
       (SELECT count(*) FROM manual_test_readings) AS manual_test_readings,
       (SELECT count(*) FROM risk_reports) AS risk_reports,
       (SELECT count(*) FROM notifications) AS notifications`,
  );

  const row = rows[0];
  res.json({
    farms: Number(row.farms),
    ponds: Number(row.ponds),
    devices: Number(row.devices),
    sensorReadings: Number(row.sensor_readings),
    manualTestReadings: Number(row.manual_test_readings),
    riskReports: Number(row.risk_reports),
    notifications: Number(row.notifications),
  });
}

export async function monitorFarms(req, res) {
  const { limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `SELECT id, user_id, name, location_area, created_at
     FROM farms
     ORDER BY created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );

  res.json({
    items: rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      locationArea: row.location_area,
      createdAt: row.created_at,
    })),
    limit,
    offset,
  });
}

export async function monitorPonds(req, res) {
  const { farmId, limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `SELECT id, farm_id, name, status, stocking_date
     FROM ponds
     WHERE ($1::uuid IS NULL OR farm_id = $1)
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [farmId ?? null, limit, offset],
  );

  res.json({
    items: rows.map((row) => ({
      id: row.id,
      farmId: row.farm_id,
      name: row.name,
      status: row.status,
      stockingDate: row.stocking_date,
    })),
    limit,
    offset,
  });
}

export async function monitorDevices(req, res) {
  const { pondId, limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `SELECT id, pond_id, device_serial, status, last_seen_at
     FROM devices
     WHERE ($1::uuid IS NULL OR pond_id = $1)
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [pondId ?? null, limit, offset],
  );

  res.json({
    items: rows.map((row) => ({
      id: row.id,
      pondId: row.pond_id,
      deviceSerial: row.device_serial,
      status: row.status,
      lastSeenAt: row.last_seen_at,
    })),
    limit,
    offset,
  });
}

export async function monitorReadings(req, res) {
  const { pondId, parameter, source, from, to, limit, offset } = req.validatedQuery;

  const { rowCount } = await query('SELECT 1 FROM ponds WHERE id = $1', [pondId]);
  if (rowCount === 0) {
    throw new AppError('Pond not found', 404, 'NOT_FOUND');
  }

  const { rows } = await query(
    `SELECT source, reading_id, sensor_reading_id, sensor_id, parameter, value, unit,
            quality_flag, recorded_at
     FROM (
       SELECT 'sensor'::text AS source,
              sr.id::text AS reading_id,
              sr.id AS sensor_reading_id,
              s.id AS sensor_id,
              s.sensor_type::text AS parameter,
              sr.value,
              s.unit,
              sr.quality_flag,
              sr.recorded_at
       FROM sensor_readings sr
       JOIN sensors s ON s.id = sr.sensor_id
       JOIN devices d ON d.id = s.device_id
       WHERE d.pond_id = $1
         AND ($2::text IS NULL OR $2 = 'sensor')
         AND ($3::text IS NULL OR s.sensor_type::text = $3)
         AND ($4::timestamptz IS NULL OR sr.recorded_at >= $4)
         AND ($5::timestamptz IS NULL OR sr.recorded_at <= $5)
       UNION ALL
       SELECT 'manual'::text,
              m.id::text,
              NULL::bigint,
              NULL::uuid,
              m.parameter,
              m.value,
              m.unit,
              NULL::reading_quality,
              m.recorded_at
       FROM manual_test_readings m
       WHERE m.pond_id = $1
         AND ($2::text IS NULL OR $2 = 'manual')
         AND ($3::text IS NULL OR m.parameter = $3)
         AND ($4::timestamptz IS NULL OR m.recorded_at >= $4)
         AND ($5::timestamptz IS NULL OR m.recorded_at <= $5)
     ) combined
     ORDER BY recorded_at DESC
     LIMIT $6 OFFSET $7`,
    [pondId, source ?? null, parameter ?? null, from ?? null, to ?? null, limit, offset],
  );

  res.json({
    items: rows.map((row) => {
      if (row.source === 'sensor') {
        return {
          source: 'sensor',
          id: Number(row.sensor_reading_id),
          sensorId: row.sensor_id,
          parameter: row.parameter,
          value: Number(row.value),
          qualityFlag: row.quality_flag,
          recordedAt: row.recorded_at,
        };
      }

      return {
        source: 'manual',
        id: row.reading_id,
        parameter: row.parameter,
        value: Number(row.value),
        unit: row.unit,
        recordedAt: row.recorded_at,
      };
    }),
    limit,
    offset,
  });
}

export async function monitorRiskReports(req, res) {
  const { pondId, riskLevel, limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `SELECT id, pond_id, risk_level, risk_score, analysis_engine, explanation_bn,
            recommendations_bn, generated_at
     FROM risk_reports
     WHERE ($1::uuid IS NULL OR pond_id = $1)
       AND ($2::risk_level IS NULL OR risk_level = $2)
     ORDER BY generated_at DESC
     LIMIT $3 OFFSET $4`,
    [pondId ?? null, riskLevel ?? null, limit, offset],
  );

  res.json({
    items: rows.map((row) => ({
      id: row.id,
      pondId: row.pond_id,
      riskLevel: row.risk_level,
      riskScore: row.risk_score === null ? null : Number(row.risk_score),
      analysisEngine: row.analysis_engine,
      explanationBn: row.explanation_bn,
      recommendationsBn: row.recommendations_bn,
      generatedAt: row.generated_at,
    })),
    limit,
    offset,
  });
}

export async function monitorNotifications(req, res) {
  const { pondId, isRead, limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `SELECT id, user_id, pond_id, risk_report_id, title, channel, is_read, created_at
     FROM notifications
     WHERE ($1::uuid IS NULL OR pond_id = $1)
       AND ($2::boolean IS NULL OR is_read = $2)
     ORDER BY created_at DESC
     LIMIT $3 OFFSET $4`,
    [pondId ?? null, isRead ?? null, limit, offset],
  );

  res.json({
    items: rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      pondId: row.pond_id,
      riskReportId: row.risk_report_id,
      title: row.title,
      channel: row.channel,
      isRead: row.is_read,
      createdAt: row.created_at,
    })),
    limit,
    offset,
  });
}
