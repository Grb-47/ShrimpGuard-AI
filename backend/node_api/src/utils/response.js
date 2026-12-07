function numeric(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return Number(value);
}

function numericId(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return Number(value);
}

export function toUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toFarm(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    locationArea: row.location_area,
    area: numeric(row.area),
    areaUnit: row.area_unit,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toPond(row) {
  return {
    id: row.id,
    farmId: row.farm_id,
    name: row.name,
    area: numeric(row.area),
    areaUnit: row.area_unit,
    depth: numeric(row.depth),
    depthUnit: row.depth_unit,
    status: row.status,
    stockingDate: row.stocking_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toDevice(row) {
  return {
    id: row.id,
    pondId: row.pond_id,
    deviceSerial: row.device_serial,
    name: row.name,
    status: row.status,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toSensorReading(row, meta = {}) {
  return {
    id: numericId(row.id),
    sensorId: row.sensor_id ?? meta.sensorId ?? null,
    parameter: row.parameter ?? meta.parameter ?? null,
    value: numeric(row.value),
    unit: row.unit ?? meta.unit ?? null,
    qualityFlag: row.quality_flag ?? meta.qualityFlag ?? 'valid',
    recordedAt: row.recorded_at,
    createdAt: row.created_at,
  };
}

export function toManualReading(row) {
  return {
    id: row.id,
    pondId: row.pond_id,
    recordedBy: row.recorded_by,
    parameter: row.parameter,
    value: numeric(row.value),
    unit: row.unit,
    testKitName: row.test_kit_name,
    notes: row.notes,
    recordedAt: row.recorded_at,
    createdAt: row.created_at,
  };
}

export function toRiskReport(row) {
  return {
    id: row.id,
    pondId: row.pond_id,
    riskLevel: row.risk_level,
    riskScore: numeric(row.risk_score),
    summary: row.summary,
    factors: row.factors,
    analysisEngine: row.analysis_engine,
    explanationBn: row.explanation_bn,
    recommendationsBn: row.recommendations_bn,
    modelVersion: row.model_version,
    generatedAt: row.generated_at,
    createdAt: row.created_at,
  };
}

export function toNotification(row) {
  return {
    id: row.id,
    userId: row.user_id,
    pondId: row.pond_id,
    riskReportId: row.risk_report_id,
    title: row.title,
    message: row.message,
    channel: row.channel,
    isRead: row.is_read,
    sentAt: row.sent_at,
    createdAt: row.created_at,
  };
}

export function aiTextStatus(report) {
  const hasExplanation = Boolean(report.explanationBn);
  const hasRecommendations = Boolean(report.recommendationsBn);
  if (hasExplanation && hasRecommendations) {
    return 'available';
  }
  if (hasExplanation || hasRecommendations) {
    return 'partial';
  }
  return 'unavailable';
}
