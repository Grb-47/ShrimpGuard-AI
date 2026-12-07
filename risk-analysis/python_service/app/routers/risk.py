"""Risk analysis endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.config import settings
from app.dependencies import verify_internal_key
from app.rules.water_quality_rules import evaluate_readings
from app.schemas.risk import AnalyzeRequest, AnalyzeResponse
from app.services.anomaly_detection import detect_anomalies
from app.services.gemini_service import generate_bengali_text
from app.services.recommendation_service import build_recommendations
from app.services.risk_classifier import classify_risk
from app.services.trend_analysis import analyze_trends

router = APIRouter(tags=["risk"])

MODEL_VERSION = "rules-v0"


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    dependencies=[Depends(verify_internal_key)],
)
async def analyze(payload: AnalyzeRequest) -> AnalyzeResponse:
    factors = evaluate_readings(payload.readings, settings.thresholds)
    trends = analyze_trends(payload.history)
    anomalies = detect_anomalies(payload.history)
    risk_level, risk_score, summary = classify_risk(factors)
    recommendations = build_recommendations(factors)

    explanation = None
    recommendations_bn = None
    if risk_level is not None:
        explanation, recommendations_bn = await generate_bengali_text(
            risk_level=risk_level,
            summary=summary,
            factor_messages=[factor.message for factor in factors]
            + [anomaly.message for anomaly in anomalies],
            recommendation_titles=[item.title for item in recommendations],
        )

    return AnalyzeResponse(
        status="ok" if risk_level is not None else "not_configured",
        risk_level=risk_level,
        risk_score=risk_score,
        summary=summary,
        factors=factors,
        trends=trends,
        anomalies=anomalies,
        recommendations=recommendations,
        explanation_bn=explanation,
        recommendations_bn=recommendations_bn,
        analysis_engine=MODEL_VERSION,
        model_version=MODEL_VERSION,
        generated_at=datetime.now(timezone.utc),
    )
