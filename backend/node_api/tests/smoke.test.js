process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = '';
process.env.JWT_SECRET = 'smoke-test-secret-value';
process.env.RISK_SERVICE_URL = 'http://127.0.0.1:9';

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

const { default: app } = await import('../src/app.js');
const { closeDatabase } = await import('../src/config/db.js');

const FARMER_ID = '11111111-1111-4111-8111-111111111111';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await closeDatabase();
});

function tokenFor(role) {
  return jwt.sign(
    { sub: FARMER_ID, role, email: `${role}@example.test` },
    process.env.JWT_SECRET,
    { expiresIn: '5m' },
  );
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json().catch(() => null);
  return { response, body };
}

test('health reports the service status without a database', async () => {
  const { response, body } = await request('/health');
  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'not_connected');
});

test('protected routes require a bearer token', async () => {
  const { response, body } = await request('/farms');
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('invalid tokens are rejected', async () => {
  const { response, body } = await request('/farmers/me', {
    headers: { Authorization: 'Bearer not-a-real-token' },
  });
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('farmers cannot access admin monitoring', async () => {
  const { response, body } = await request('/admin/monitoring/summary', {
    headers: { Authorization: `Bearer ${tokenFor('farmer')}` },
  });
  assert.equal(response.status, 403);
  assert.equal(body.error.code, 'FORBIDDEN');
});

test('admin endpoints reject anonymous callers', async () => {
  const { response, body } = await request('/admin/monitoring/summary');
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('registration validates the body', async () => {
  const { response, body } = await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: 'A', email: 'bad', password: 'short' }),
  });
  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(body.error.details));
});

test('registration rejects a client-supplied admin role', async () => {
  const { response, body } = await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Attacker',
      email: 'attacker@example.test',
      password: 'example-password',
      role: 'admin',
    }),
  });
  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('risk analysis requires a valid pondId', async () => {
  const { response, body } = await request('/risk/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenFor('farmer')}`,
    },
    body: JSON.stringify({ pondId: 'not-a-uuid' }),
  });
  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('unknown routes return the nested 404 shape', async () => {
  const { response, body } = await request('/does-not-exist');
  assert.equal(response.status, 404);
  assert.equal(body.error.code, 'NOT_FOUND');
});
