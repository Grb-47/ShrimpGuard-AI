-- ============================================================
-- ShrimpGuard AI - Read-only schema verification
-- Team: CSE4104-7C-T04
--
-- Run with:
--   psql "$DATABASE_URL" -f database/scripts/verify_schema.sql
--
-- This script only reads catalog/table metadata. It does not create, alter,
-- or delete anything.
-- ============================================================

\set ON_ERROR_STOP on

-- 1. Required tables
SELECT expected.table_name,
       (t.table_name IS NOT NULL) AS present
FROM (
    VALUES
        ('users'),
        ('farms'),
        ('ponds'),
        ('devices'),
        ('sensors'),
        ('sensor_readings'),
        ('manual_test_readings'),
        ('risk_reports'),
        ('notifications')
) AS expected(table_name)
LEFT JOIN information_schema.tables t
       ON t.table_schema = 'public'
      AND t.table_name = expected.table_name
ORDER BY expected.table_name;

-- 2. Required enum values
WITH expected(enum_name, enum_value, position) AS (
    VALUES
        ('user_role', 'farmer', 1),
        ('user_role', 'admin', 2),
        ('pond_status', 'active', 1),
        ('pond_status', 'inactive', 2),
        ('pond_status', 'archived', 3),
        ('device_status', 'online', 1),
        ('device_status', 'offline', 2),
        ('device_status', 'maintenance', 3),
        ('device_status', 'unknown', 4),
        ('sensor_type', 'ph', 1),
        ('sensor_type', 'dissolved_oxygen', 2),
        ('sensor_type', 'temperature', 3),
        ('sensor_type', 'salinity', 4),
        ('sensor_type', 'turbidity', 5),
        ('reading_quality', 'valid', 1),
        ('reading_quality', 'suspect', 2),
        ('reading_quality', 'invalid', 3),
        ('risk_level', 'low', 1),
        ('risk_level', 'moderate', 2),
        ('risk_level', 'high', 3),
        ('risk_level', 'critical', 4),
        ('notification_channel', 'in_app', 1),
        ('notification_channel', 'push', 2),
        ('notification_channel', 'sms', 3)
)
SELECT expected.enum_name,
       expected.enum_value,
       EXISTS (
           SELECT 1
           FROM pg_type t
           JOIN pg_enum e ON e.enumtypid = t.oid
           WHERE t.typname = expected.enum_name
             AND e.enumlabel = expected.enum_value
       ) AS present
FROM expected
ORDER BY expected.enum_name, expected.position;

-- 3. Critical columns used by the Week 06 backend
SELECT expected.table_name,
       expected.column_name,
       (c.column_name IS NOT NULL) AS present
FROM (
    VALUES
        ('users', 'password_hash'),
        ('users', 'role'),
        ('farms', 'user_id'),
        ('ponds', 'farm_id'),
        ('devices', 'pond_id'),
        ('sensors', 'device_id'),
        ('sensors', 'sensor_type'),
        ('sensor_readings', 'sensor_id'),
        ('sensor_readings', 'recorded_at'),
        ('manual_test_readings', 'recorded_by'),
        ('manual_test_readings', 'parameter'),
        ('risk_reports', 'explanation_bn'),
        ('risk_reports', 'recommendations_bn'),
        ('risk_reports', 'model_version'),
        ('notifications', 'risk_report_id'),
        ('notifications', 'is_read')
) AS expected(table_name, column_name)
LEFT JOIN information_schema.columns c
       ON c.table_schema = 'public'
      AND c.table_name = expected.table_name
      AND c.column_name = expected.column_name
ORDER BY expected.table_name, expected.column_name;
