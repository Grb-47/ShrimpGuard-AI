const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api/v1';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@shrimguard.example.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const FARMER_PASSWORD = 'FarmerPass123!';
const FARMER_EMAIL = `farmer.demo.${Date.now()}@shrimguard.example.com`;

const STATUS_TEXT = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

const WIDTH = 74;
const rule = (char = '=') => char.repeat(WIDTH);

function heading(text) {
  console.log('');
  console.log(rule('='));
  console.log(`  ${text}`);
  console.log(rule('='));
}

function step(text, note) {
  console.log('');
  console.log(rule('-'));
  console.log(`  ${text}`);
  if (note) {
    console.log(`  (${note})`);
  }
  console.log(rule('-'));
}

function jsonPreview(value) {
  if (value === null || value === undefined) {
    return '  (empty body)';
  }
  if (typeof value === 'string') {
    return `  ${value}`;
  }
  return JSON.stringify(value, null, 2)
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');
}

function tokenPrefix(token) {
  if (!token) {
    return '(none)';
  }
  return `${token.slice(0, 24)}...`;
}

function maskSensitive(value) {
  if (Array.isArray(value)) {
    return value.map(maskSensitive);
  }
  if (value && typeof value === 'object') {
    const masked = {};
    for (const [key, entry] of Object.entries(value)) {
      const isToken = key === 'token' || key === 'accessToken' || key === 'refreshToken';
      const isSecret = key === 'password' || key === 'passwordHash';
      if (isSecret) {
        masked[key] = '***';
      } else if (isToken && typeof entry === 'string') {
        masked[key] = tokenPrefix(entry);
      } else {
        masked[key] = maskSensitive(entry);
      }
    }
    return masked;
  }
  return value;
}

const summary = [];

async function call(label, method, path, options = {}) {
  const { token, body, note } = options;
  const url = `${BASE_URL}${path}`;
  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  step(`${label}  ->  ${method} ${path}`, note);
  if (body !== undefined) {
    console.log('  Request body:');
    console.log(jsonPreview(maskSensitive(body)));
  }
  if (token) {
    console.log(`  Authorization: Bearer ${tokenPrefix(token)}`);
  }

  let status;
  let data;
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    status = response.status;
    const raw = await response.text();
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = raw;
    }
  } catch (error) {
    console.log('');
    console.log('  REQUEST FAILED');
    console.log(`  ${error.message}`);
    summary.push({ label, method, path, status: 'ERR' });
    return { status: 0, data: null, ok: false };
  }

  console.log('');
  console.log(`  HTTP ${status} ${STATUS_TEXT[status] || ''}`.trimEnd());
  console.log('  Response:');
  console.log(jsonPreview(maskSensitive(data)));

  summary.push({ label, method, path, status });
  return { status, data, ok: status >= 200 && status < 300 };
}

function missing(message) {
  console.log('');
  console.log(`  SKIPPED: ${message}`);
}

async function main() {
  if (!ADMIN_PASSWORD) {
    console.error('ADMIN_PASSWORD environment variable is required.');
    console.error('Run:  ADMIN_PASSWORD="<admin password>" node scripts/live-verify.js');
    process.exit(1);
  }

  heading('ShrimpGuard AI - Live API Verification');
  console.log(`  Base URL   : ${BASE_URL}`);
  console.log(`  Farmer     : ${FARMER_EMAIL}`);
  console.log(`  Admin      : ${ADMIN_EMAIL}`);
  console.log(`  Started at : ${new Date().toISOString()}`);

  // ======================================================================
  // SECTION 1: AUTHENTICATION FLOW
  // ======================================================================
  heading('SECTION 1: AUTHENTICATION FLOW');

  const register = await call('1.1  Register a new farmer', 'POST', '/auth/register', {
    body: {
      fullName: 'Demo Farmer',
      email: FARMER_EMAIL,
      phone: '+8801700000000',
      password: FARMER_PASSWORD,
    },
  });

  let farmerToken = null;
  const farmerLogin = await call('1.2  Farmer login', 'POST', '/auth/login', {
    body: { email: FARMER_EMAIL, password: FARMER_PASSWORD },
  });
  if (farmerLogin.ok && farmerLogin.data?.token) {
    farmerToken = farmerLogin.data.token;
    console.log('');
    console.log(`  JWT prefix (farmer): ${tokenPrefix(farmerToken)}`);
  }

  let adminToken = null;
  const adminLogin = await call('1.3  Admin login', 'POST', '/auth/login', {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  if (adminLogin.ok && adminLogin.data?.token) {
    adminToken = adminLogin.data.token;
    console.log('');
    console.log(`  JWT prefix (admin) : ${tokenPrefix(adminToken)}`);
  }

  if (farmerToken) {
    await call('1.4  Get farmer profile (authorized)', 'GET', '/farmers/me', {
      token: farmerToken,
    });
  } else {
    missing('farmer token unavailable, cannot call GET /farmers/me');
  }

  // ======================================================================
  // SECTION 2: CORE API & ADMIN MONITORING FLOW
  // ======================================================================
  heading('SECTION 2: CORE API & ADMIN MONITORING FLOW');

  if (!farmerToken) {
    missing('farmer token unavailable, cannot run Section 2');
  } else {
    const farm = await call('2.1  Create farm', 'POST', '/farms', {
      token: farmerToken,
      body: {
        name: 'Demo Shrimp Farm',
        locationArea: 'Khulna, Bangladesh',
        area: 12.5,
        areaUnit: 'hectare',
      },
    });
    const farmId = farm.data?.id;

    let pondId = null;
    if (farmId) {
      const pond = await call('2.2  Create pond', 'POST', '/ponds', {
        token: farmerToken,
        body: {
          farmId,
          name: 'Demo Pond 1',
          area: 2.5,
          areaUnit: 'hectare',
          depth: 1.5,
          depthUnit: 'meter',
          status: 'active',
          stockingDate: '2026-11-01',
        },
      });
      pondId = pond.data?.id;
    } else {
      missing('farm was not created, cannot create pond');
    }

    let deviceId = null;
    if (pondId) {
      const device = await call(
        '2.3  Register ESP32 device (prerequisite for sensor ingest)',
        'POST',
        '/devices',
        {
          token: farmerToken,
          body: {
            pondId,
            deviceSerial: `ESP32-DEMO-${Date.now()}`,
            name: 'ESP32 Pond Node',
          },
        },
      );
      deviceId = device.data?.id;
    } else {
      missing('pond was not created, cannot register device');
    }

    if (deviceId) {
      const now = new Date().toISOString();
      await call('2.4  Ingest ESP32 sensor readings', 'POST', '/readings', {
        token: farmerToken,
        body: {
          deviceId,
          qualityFlag: 'valid',
          values: [
            { parameter: 'ph', value: 7.8, recordedAt: now },
            { parameter: 'dissolved_oxygen', value: 5.2, recordedAt: now },
            { parameter: 'temperature', value: 29.5, recordedAt: now },
            { parameter: 'salinity', value: 12.0, recordedAt: now },
          ],
        },
      });
    } else {
      missing('device was not registered, cannot ingest sensor readings');
    }

    if (pondId) {
      await call('2.5  Add manual ammonia reading', 'POST', '/readings/manual', {
        token: farmerToken,
        body: {
          pondId,
          parameter: 'ammonia',
          value: 0.45,
          unit: 'mg/L',
          testKitName: 'API Ammonia Test Kit',
          notes: 'Manual ammonia check from live verification',
          recordedAt: new Date().toISOString(),
        },
      });

      await call('2.6  Analyze pond risk', 'POST', '/risk/analyze', {
        token: farmerToken,
        body: { pondId },
      });
    } else {
      missing('pond was not created, cannot add readings or analyze risk');
    }
  }

  if (adminToken) {
    await call('2.7  Read-only admin monitoring summary', 'GET', '/admin/monitoring/summary', {
      token: adminToken,
    });
  } else {
    missing('admin token unavailable, cannot call GET /admin/monitoring/summary');
  }

  // ======================================================================
  // SUMMARY
  // ======================================================================
  heading('VERIFICATION SUMMARY');
  for (const entry of summary) {
    const status = String(entry.status).padStart(3, ' ');
    const route = `${entry.method} ${entry.path}`;
    console.log(`  [${status}]  ${route.padEnd(28)} ${entry.label}`);
  }
  console.log('');
}

main().catch((error) => {
  console.error('');
  console.error('Verification script failed:', error);
  process.exit(1);
});
