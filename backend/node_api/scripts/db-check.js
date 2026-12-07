import { query, closeDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const REQUIRED_TABLES = [
  'users',
  'farms',
  'ponds',
  'devices',
  'sensors',
  'sensor_readings',
  'manual_test_readings',
  'risk_reports',
  'notifications',
];

const REQUIRED_ENUMS = {
  user_role: ['farmer', 'admin'],
  pond_status: ['active', 'inactive', 'archived'],
  device_status: ['online', 'offline', 'maintenance', 'unknown'],
  sensor_type: ['ph', 'dissolved_oxygen', 'temperature', 'salinity', 'turbidity'],
  reading_quality: ['valid', 'suspect', 'invalid'],
  risk_level: ['low', 'moderate', 'high', 'critical'],
  notification_channel: ['in_app', 'push', 'sms'],
};

async function main() {
  if (!env.databaseUrl) {
    console.error('FAIL DATABASE_URL is not configured.');
    process.exitCode = 1;
    return;
  }

  const tables = await query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
  );
  const existingTables = new Set(tables.rows.map((row) => row.table_name));
  const missingTables = REQUIRED_TABLES.filter((name) => !existingTables.has(name));

  for (const name of REQUIRED_TABLES) {
    console.log(`${existingTables.has(name) ? 'OK  ' : 'FAIL'} table ${name}`);
  }

  const enums = await query(
    `SELECT t.typname AS enum_name, e.enumlabel AS enum_value
     FROM pg_type t
     JOIN pg_enum e ON e.enumtypid = t.oid
     WHERE t.typname = ANY($1::text[])
     ORDER BY t.typname, e.enumsortorder`,
    [Object.keys(REQUIRED_ENUMS)],
  );

  const enumValues = new Map();
  for (const row of enums.rows) {
    const values = enumValues.get(row.enum_name) || [];
    values.push(row.enum_value);
    enumValues.set(row.enum_name, values);
  }

  let enumMismatch = false;
  for (const [enumName, expected] of Object.entries(REQUIRED_ENUMS)) {
    const actual = enumValues.get(enumName) || [];
    const matches =
      actual.length === expected.length && expected.every((value) => actual.includes(value));
    if (!matches) {
      enumMismatch = true;
    }
    console.log(
      `${matches ? 'OK  ' : 'FAIL'} enum ${enumName} [${actual.join(', ')}]`,
    );
  }

  const columns = await query(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'`,
  );
  const columnSet = new Set(columns.rows.map((row) => `${row.table_name}.${row.column_name}`));
  const criticalColumns = [
    'users.password_hash',
    'farms.user_id',
    'ponds.farm_id',
    'devices.pond_id',
    'sensors.device_id',
    'sensor_readings.recorded_at',
    'manual_test_readings.recorded_by',
    'risk_reports.recommendations_bn',
    'risk_reports.model_version',
    'notifications.risk_report_id',
  ];
  for (const column of criticalColumns) {
    console.log(`${columnSet.has(column) ? 'OK  ' : 'FAIL'} column ${column}`);
  }

  const failed =
    missingTables.length > 0 ||
    enumMismatch ||
    criticalColumns.some((column) => !columnSet.has(column));

  if (failed) {
    console.error('Schema check failed. Apply database/schema/001_initial_schema.sql first.');
    process.exitCode = 1;
  } else {
    console.log('Schema check passed.');
  }
}

main()
  .catch((error) => {
    console.error('Schema check could not run:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase().catch(() => {});
  });
