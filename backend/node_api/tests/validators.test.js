import test from 'node:test';
import assert from 'node:assert/strict';

import {
  adminReadingsQuerySchema,
  farmerUpdateSchema,
  farmCreateSchema,
  manualReadingCreateSchema,
  registerSchema,
  riskAnalyzeSchema,
  sensorReadingBatchSchema,
} from '../src/validators/schemas.js';

const UUID = '11111111-1111-4111-8111-111111111111';

test('register accepts a farmer payload', () => {
  const result = registerSchema.parse({
    fullName: 'Shefa Hassan Shefa',
    email: 'Farmer@Example.Test',
    phone: '01XXXXXXXXX',
    password: 'example-password',
  });
  assert.equal(result.email, 'Farmer@Example.Test');
});

test('register rejects a client-supplied role', () => {
  assert.throws(
    () =>
      registerSchema.parse({
        fullName: 'Attacker',
        email: 'attacker@example.test',
        password: 'example-password',
        role: 'admin',
      }),
    /Unrecognized key/,
  );
});

test('register rejects a short password and invalid email', () => {
  assert.throws(() =>
    registerSchema.parse({ fullName: 'A', email: 'not-an-email', password: 'short' }),
  );
});

test('farmer update requires at least one field', () => {
  assert.throws(() => farmerUpdateSchema.parse({}), /At least one field/);
});

test('farm create accepts optional numeric values', () => {
  const result = farmCreateSchema.parse({ name: 'Coastal Farm 1', area: '2.5' });
  assert.equal(result.area, 2.5);
});

test('farm create treats null area as omitted', () => {
  const result = farmCreateSchema.parse({ name: 'Coastal Farm 1', area: null });
  assert.equal(result.area, undefined);
});

test('sensor batch rejects ammonia', () => {
  assert.throws(
    () =>
      sensorReadingBatchSchema.parse({
        deviceId: UUID,
        values: [{ parameter: 'ammonia', value: 0.2, recordedAt: new Date().toISOString() }],
      }),
    /Invalid enum value/,
  );
});

test('sensor batch rejects turbidity for the current scope', () => {
  assert.throws(
    () =>
      sensorReadingBatchSchema.parse({
        deviceId: UUID,
        values: [{ parameter: 'turbidity', value: 10, recordedAt: new Date().toISOString() }],
      }),
    /Invalid enum value/,
  );
});

test('manual reading defaults to ammonia', () => {
  const result = manualReadingCreateSchema.parse({
    pondId: UUID,
    value: 0.25,
    unit: 'TBC',
  });
  assert.equal(result.parameter, 'ammonia');
});

test('risk analyze requires a UUID pondId', () => {
  assert.throws(() => riskAnalyzeSchema.parse({ pondId: 'not-a-uuid' }));
  assert.equal(riskAnalyzeSchema.parse({ pondId: UUID }).pondId, UUID);
});

test('admin readings applies default pagination', () => {
  const result = adminReadingsQuerySchema.parse({ pondId: UUID });
  assert.equal(result.limit, 100);
  assert.equal(result.offset, 0);
});

test('admin readings accepts ammonia as a manual parameter filter', () => {
  const result = adminReadingsQuerySchema.parse({
    pondId: UUID,
    source: 'manual',
    parameter: 'ammonia',
  });
  assert.equal(result.parameter, 'ammonia');
});

test('admin readings rejects an unknown source', () => {
  assert.throws(() => adminReadingsQuerySchema.parse({ pondId: UUID, source: 'other' }));
});
