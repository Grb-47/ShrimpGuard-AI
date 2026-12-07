import test from 'node:test';
import assert from 'node:assert/strict';

import {
  aiTextStatus,
  toFarm,
  toNotification,
  toRiskReport,
  toSensorReading,
} from '../src/utils/response.js';

test('toFarm converts numeric strings to numbers', () => {
  const farm = toFarm({
    id: 'farms-id',
    user_id: 'user-id',
    name: 'Coastal Farm 1',
    location_area: 'Satkhira',
    area: '2.50',
    area_unit: 'TBC',
    created_at: 'created',
    updated_at: 'updated',
  });
  assert.equal(farm.area, 2.5);
  assert.equal(farm.userId, 'user-id');
  assert.equal(farm.locationArea, 'Satkhira');
});

test('toSensorReading converts bigint id and numeric value', () => {
  const reading = toSensorReading({
    id: '1024',
    sensor_id: 'sensor-id',
    parameter: 'ph',
    value: '6.8000',
    unit: 'TBC',
    quality_flag: 'valid',
    recorded_at: '2026-11-23T08:30:00Z',
    created_at: '2026-11-23T08:31:00Z',
  });
  assert.equal(reading.id, 1024);
  assert.equal(reading.value, 6.8);
  assert.equal(reading.parameter, 'ph');
});

test('toRiskReport maps nullable recommendation text', () => {
  const report = toRiskReport({
    id: 'report-id',
    pond_id: 'pond-id',
    risk_level: 'moderate',
    risk_score: '55.00',
    summary: 'summary',
    factors: { items: [] },
    analysis_engine: 'rules-v0',
    explanation_bn: null,
    recommendations_bn: 'পরামর্শ',
    model_version: 'rules-v0',
    generated_at: '2026-11-23T08:40:00Z',
    created_at: '2026-11-23T08:40:00Z',
  });
  assert.equal(report.riskScore, 55);
  assert.equal(report.explanationBn, null);
  assert.equal(report.recommendationsBn, 'পরামর্শ');
});

test('aiTextStatus reports available, partial, and unavailable', () => {
  assert.equal(aiTextStatus({ explanationBn: 'a', recommendationsBn: 'b' }), 'available');
  assert.equal(aiTextStatus({ explanationBn: null, recommendationsBn: 'b' }), 'partial');
  assert.equal(aiTextStatus({ explanationBn: null, recommendationsBn: null }), 'unavailable');
});

test('toNotification preserves read state', () => {
  const notification = toNotification({
    id: 'notification-id',
    user_id: 'user-id',
    pond_id: 'pond-id',
    risk_report_id: 'report-id',
    title: 'Title',
    message: 'Message',
    channel: 'in_app',
    is_read: false,
    sent_at: null,
    created_at: '2026-11-23T08:41:00Z',
  });
  assert.equal(notification.isRead, false);
  assert.equal(notification.channel, 'in_app');
});
