import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { toRiskReport } from '../utils/response.js';
import { analyzeRisk, isTransientRiskServiceError } from './riskClient.service.js';

const RISK_LEVELS = ['low', 'moderate', 'high', 'critical'];
const RISK_RANK = { low: 1, moderate: 2, high: 3, critical: 4 };

const NOT_CONFIGURED_MESSAGE =
  'Expert-validated thresholds are not configured. No risk level was assigned.';
const PENDING_MESSAGE =
  'Readings are stored. Risk analysis is pending; no risk level was assigned.';

async function getOwnedPond(pondId, userId) {
  const { rows } = await query(
    `SELECT p.id, p.status
     FROM ponds p
     JOIN farms f ON f.id = p.farm_id
     WHERE p.id = $1 AND f.user_id = $2`,
    [pondId, userId],
  );

  if (rows.length === 0) {
    throw new AppError('Pond not found or access denied', 403, 'FORBIDDEN');
  }

  return rows[0];
}

async function collectPondData(pondId) {
  const latestSensor = await query(
    `SELECT DISTINCT ON (s.sensor_type)
            s.sensor_type AS parameter, sr.value, s.unit, sr.recorded_at
     FROM sensor_readings sr
     JOIN sensors s ON s.id = sr.sensor_id
     JOIN devices d ON d.id = s.device_id
     WHERE d.pond_id = $1
       AND s.sensor_type <> 'turbidity'
       AND sr.quality_flag <> 'invalid'
     ORDER BY s.sensor_type, sr.recorded_at DESC`,
    [pondId],
  );

  const latestManual = await query(
    `SELECT parameter, value, unit, recorded_at
     FROM manual_test_readings
     WHERE pond_id = $1 AND parameter = 'ammonia'
     ORDER BY recorded_at DESC
     LIMIT 1`,
    [pondId],
  );

  const readings = {};
  for (const row of latestSensor.rows) {
    readings[row.parameter] = {
      value: Number(row.value),
      unit: row.unit,
      recorded_at: row.recorded_at.toISOString(),
      source: 'sensor',
    };
  }

  if (latestManual.rows.length > 0) {
    const row = latestManual.rows[0];
    readings.ammonia = {
      value: Number(row.value),
      unit: row.unit,
      recorded_at: row.recorded_at.toISOString(),
      source: 'manual',
    };
  }

  const sensorHistory = await query(
    `SELECT parameter, value, recorded_at
     FROM (
       SELECT s.sensor_type AS parameter, sr.value, sr.recorded_at,
              row_number() OVER (
                PARTITION BY s.sensor_type ORDER BY sr.recorded_at DESC
              ) AS row_number
       FROM sensor_readings sr
       JOIN sensors s ON s.id = sr.sensor_id
       JOIN devices d ON d.id = s.device_id
       WHERE d.pond_id = $1
         AND s.sensor_type <> 'turbidity'
         AND sr.quality_flag <> 'invalid'
     ) recent
     WHERE row_number <= $2
     ORDER BY recorded_at ASC`,
    [pondId, env.riskHistoryLimit],
  );

  const manualHistory = await query(
    `SELECT parameter, value, recorded_at
     FROM (
       SELECT parameter, value, recorded_at,
              row_number() OVER (
                PARTITION BY parameter ORDER BY recorded_at DESC
              ) AS row_number
       FROM manual_test_readings
       WHERE pond_id = $1
     ) recent
     WHERE row_number <= $2
     ORDER BY recorded_at ASC`,
    [pondId, env.riskHistoryLimit],
  );

  const history = [...sensorHistory.rows, ...manualHistory.rows]
    .map((row) => ({
      parameter: row.parameter,
      value: Number(row.value),
      recorded_at: row.recorded_at.toISOString(),
    }))
    .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));

  return { readings, history };
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function deriveRecommendationsBn(recommendations) {
  if (!Array.isArray(recommendations)) {
    return null;
  }

  const parts = recommendations
    .map((item) => (item ? nonEmptyString(item.description_bn) : null))
    .filter(Boolean);

  return parts.length > 0 ? parts.join('\n') : null;
}

function notificationBody(riskLevel) {
  return {
    title: 'Water-quality risk detected',
    message: `A ${riskLevel} environmental risk was detected for your pond. Review the latest report.`,
  };
}

async function persistReport({ pondId, userId, data }) {
  const riskLevel = data.risk_level;
  if (!RISK_LEVELS.includes(riskLevel)) {
    throw new AppError(
      'Risk analysis service returned an invalid risk level',
      502,
      'BAD_GATEWAY',
    );
  }

  const factors = {
    items: Array.isArray(data.factors) ? data.factors : [],
    trends: Array.isArray(data.trends) ? data.trends : [],
    anomalies: Array.isArray(data.anomalies) ? data.anomalies : [],
  };
  const analysisEngine = nonEmptyString(data.analysis_engine) || 'rules-v0';
  const modelVersion = nonEmptyString(data.model_version) || analysisEngine;
  const explanationBn = nonEmptyString(data.explanation_bn);
  const recommendationsBn =
    nonEmptyString(data.recommendations_bn) || deriveRecommendationsBn(data.recommendations);
  const riskScore =
    data.risk_score !== null &&
    data.risk_score !== undefined &&
    Number.isFinite(Number(data.risk_score))
      ? Number(data.risk_score)
      : null;
  const summary = nonEmptyString(data.summary) || 'Risk classification completed.';
  const parsedGeneratedAt = data.generated_at ? new Date(data.generated_at) : new Date();
  const generatedAt = Number.isNaN(parsedGeneratedAt.getTime()) ? new Date() : parsedGeneratedAt;
  const shouldNotify =
    RISK_RANK[riskLevel] >= RISK_RANK[env.notificationMinRiskLevel];

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO risk_reports
         (pond_id, risk_level, risk_score, summary, factors, analysis_engine,
          explanation_bn, recommendations_bn, model_version, generated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, pond_id, risk_level, risk_score, summary, factors, analysis_engine,
                 explanation_bn, recommendations_bn, model_version, generated_at, created_at`,
      [
        pondId,
        riskLevel,
        riskScore,
        summary,
        factors,
        analysisEngine,
        explanationBn,
        recommendationsBn,
        modelVersion,
        generatedAt,
      ],
    );

    const report = rows[0];
    let notificationCreated = false;

    if (shouldNotify) {
      const body = notificationBody(riskLevel);
      await client.query(
        `INSERT INTO notifications
           (user_id, pond_id, risk_report_id, title, message, channel, sent_at)
         VALUES ($1, $2, $3, $4, $5, 'in_app', NOW())`,
        [userId, pondId, report.id, body.title, body.message],
      );
      notificationCreated = true;
    }

    return { report: toRiskReport(report), notificationCreated };
  });
}

export async function runRiskAnalysis({ pondId, userId }) {
  const pond = await getOwnedPond(pondId, userId);
  const { readings, history } = await collectPondData(pond.id);

  const payload = {
    pond_id: pond.id,
    readings,
    history,
    pond_context: { pond_id: pond.id, status: pond.status },
    language: 'bn',
  };

  let data;
  try {
    data = await analyzeRisk(payload);
  } catch (error) {
    if (isTransientRiskServiceError(error)) {
      return {
        status: 'pending',
        report: null,
        message: PENDING_MESSAGE,
        notificationCreated: false,
      };
    }
    throw error;
  }

  if (!data || data.status === 'not_configured') {
    return {
      status: 'not_configured',
      report: null,
      message: nonEmptyString(data && data.summary) || NOT_CONFIGURED_MESSAGE,
      notificationCreated: false,
    };
  }

  if (!data.risk_level) {
    throw new AppError(
      'Risk analysis service returned an invalid result',
      502,
      'BAD_GATEWAY',
    );
  }

  const { report, notificationCreated } = await persistReport({
    pondId: pond.id,
    userId,
    data,
  });

  return { status: 'ok', report, notificationCreated };
}
