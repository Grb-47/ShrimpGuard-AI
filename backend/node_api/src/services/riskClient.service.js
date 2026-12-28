import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const REQUEST_TIMEOUT_MS = 25_000;

const TRANSIENT_CODES = new Set([
  'RISK_SERVICE_NOT_CONFIGURED',
  'RISK_SERVICE_UNAVAILABLE',
  'RISK_SERVICE_TIMEOUT',
]);

export function isTransientRiskServiceError(error) {
  return error instanceof AppError && TRANSIENT_CODES.has(error.code);
}

export async function analyzeRisk(payload) {
  if (!env.riskServiceUrl) {
    throw new AppError(
      'RISK_SERVICE_URL is not configured',
      503,
      'RISK_SERVICE_NOT_CONFIGURED',
    );
  }

  const baseUrl = env.riskServiceUrl.replace(/\/+$/, '');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const headers = { 'Content-Type': 'application/json' };
  if (env.riskServiceApiKey) {
    headers['X-Internal-Api-Key'] = env.riskServiceApiKey;
  }

  try {
    const response = await fetch(`${baseUrl}/analyze`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new AppError(
        'Risk analysis service returned an error',
        502,
        'RISK_SERVICE_ERROR',
        data,
      );
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new AppError('Risk analysis service timed out', 504, 'RISK_SERVICE_TIMEOUT');
    }
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Risk analysis service is unavailable', 503, 'RISK_SERVICE_UNAVAILABLE');
  } finally {
    clearTimeout(timeout);
  }
}
