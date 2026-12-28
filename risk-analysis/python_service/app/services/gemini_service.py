"""Gemini explanation and recommendation layer.

Gemini explains a structured risk result and drafts practical recommendations in
Bengali. It is not allowed to perform or replace risk classification. If the key
or model is not configured, the service returns ``(None, None)`` and the
rule-based result is still preserved.

Safety rules enforced after generation:
- Both fields must contain Bengali text.
- Chemical dosing, medication, diagnosis, and treatment instructions are
  rejected. Farmers are directed to verify readings and consult an expert.
"""

import json
import re

import httpx

from app.config import settings

GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models"
MAX_FIELD_LENGTH = 2000

BENGALI_PATTERN = re.compile(r"[\u0980-\u09FF]")

BLOCKED_TERMS = (
    "mg/l",
    "mg per l",
    "dose",
    "dosage",
    "antibiotic",
    "medicine",
    "medication",
    "prescribe",
    "diagnos",
    "chemical treatment",
    "pesticide",
    "ডোজ",
    "ঔষধ",
    "ওষুধ",
    "অ্যান্টিবায়োটিক",
    "রাসায়নিক",
    "কীটনাশক",
    "রোগ নির্ণয়",
    "চিকিৎসা",
)


def _clean_bengali(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    if not cleaned or len(cleaned) > MAX_FIELD_LENGTH:
        return None
    if not BENGALI_PATTERN.search(cleaned):
        return None
    lowered = cleaned.lower()
    if any(term in lowered for term in BLOCKED_TERMS):
        return None
    return cleaned


def _extract_json(text: str) -> dict | None:
    fenced = re.search(r"```(?:json)?\s*(.*?)```", text, re.DOTALL | re.IGNORECASE)
    if fenced:
        text = fenced.group(1)
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        parsed = json.loads(text[start : end + 1])
    except (json.JSONDecodeError, TypeError):
        return None
    return parsed if isinstance(parsed, dict) else None


async def generate_bengali_text(
    risk_level: str,
    summary: str,
    factor_messages: list[str],
    recommendation_titles: list[str],
) -> tuple[str | None, str | None]:
    """Return ``(explanation_bn, recommendations_bn)`` or ``(None, None)``."""
    if not settings.gemini_api_key or not settings.gemini_model:
        return None, None

    prompt = (
        "You explain a shrimp pond water-quality risk report to a farmer in "
        "Bangladesh. Use simple Bengali. Return ONLY a JSON object with exactly "
        'two string keys: {"explanation_bn": "...", "recommendations_bn": "..."}.\n'
        "Rules:\n"
        "- Do not invent measurements or change the risk level.\n"
        "- Do not give chemical dosing, medication, diagnosis, or treatment "
        "instructions.\n"
        "- Always tell the farmer to verify the readings and consult a local "
        "aquaculture expert when needed.\n"
        "- Keep each field under 1200 characters.\n\n"
        f"Risk level: {risk_level}\n"
        f"Summary: {summary}\n"
        f"Factors: {'; '.join(factor_messages) if factor_messages else 'None'}\n"
        f"Rule-based recommendation topics: "
        f"{'; '.join(recommendation_titles) if recommendation_titles else 'None'}"
    )

    url = f"{GEMINI_ENDPOINT}/{settings.gemini_model}:generateContent"

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                url,
                params={"key": settings.gemini_api_key},
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.2,
                        "responseMimeType": "application/json",
                    },
                },
            )
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError):
        return None, None

    candidates = payload.get("candidates") or []
    if not candidates:
        return None, None

    content = candidates[0].get("content") or {}
    parts = content.get("parts") or []
    text = "".join(part.get("text", "") for part in parts).strip()
    if not text:
        return None, None

    parsed = _extract_json(text)
    if not parsed:
        return None, None

    return (
        _clean_bengali(parsed.get("explanation_bn")),
        _clean_bengali(parsed.get("recommendations_bn")),
    )


async def generate_bengali_explanation(
    risk_level: str,
    summary: str,
    factor_messages: list[str],
) -> str | None:
    """Backward-compatible helper returning only the explanation."""
    explanation, _ = await generate_bengali_text(
        risk_level=risk_level,
        summary=summary,
        factor_messages=factor_messages,
        recommendation_titles=[],
    )
    return explanation
