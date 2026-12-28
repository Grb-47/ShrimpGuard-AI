import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { aiTextStatus, toRiskReport } from '../utils/response.js';
import { runRiskAnalysis } from '../services/riskReport.service.js';

function toReportListItem(row) {
  return {
    id: row.id,
    pondId: row.pond_id,
    riskLevel: row.risk_level,
    riskScore: row.risk_score === null ? null : Number(row.risk_score),
    summary: row.summary,
    explanationBn: row.explanation_bn,
    recommendationsBn: row.recommendations_bn,
    generatedAt: row.generated_at,
  };
}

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

export async function analyze(req, res) {
  const result = await runRiskAnalysis({
    pondId: req.validatedBody.pondId,
    userId: req.user.id,
  });

  res.status(200).json(result);
}

export async function listReports(req, res) {
  const { pondId, limit, offset } = req.validatedQuery;

  await assertPondOwnership(pondId, req.user.id);

  const { rows } = await query(
    `SELECT rr.id, rr.pond_id, rr.risk_level, rr.risk_score, rr.summary,
            rr.explanation_bn, rr.recommendations_bn, rr.generated_at
     FROM risk_reports rr
     JOIN ponds p ON p.id = rr.pond_id
     JOIN farms f ON f.id = p.farm_id
     WHERE rr.pond_id = $1 AND f.user_id = $2
     ORDER BY rr.generated_at DESC
     LIMIT $3 OFFSET $4`,
    [pondId, req.user.id, limit, offset],
  );

  res.json({ items: rows.map(toReportListItem), limit, offset });
}

export async function getReport(req, res) {
  const { rows } = await query(
    `SELECT rr.id, rr.pond_id, rr.risk_level, rr.risk_score, rr.summary, rr.factors,
            rr.analysis_engine, rr.explanation_bn, rr.recommendations_bn,
            rr.model_version, rr.generated_at, rr.created_at
     FROM risk_reports rr
     JOIN ponds p ON p.id = rr.pond_id
     JOIN farms f ON f.id = p.farm_id
     WHERE rr.id = $1 AND f.user_id = $2`,
    [req.validatedParams.reportId, req.user.id],
  );

  if (rows.length === 0) {
    throw new AppError('Risk report not found', 404, 'NOT_FOUND');
  }

  const report = toRiskReport(rows[0]);
  res.json({ ...report, aiTextStatus: aiTextStatus(report) });
}
