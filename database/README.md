# ShrimpGuard AI Database Notes

Team: CSE4104-7C-T04

The canonical schema is `database/schema/001_initial_schema.sql`. It matches the
Week 04 ER diagram and must not be redesigned for the backend work.

## Applying the schema (non-destructive)

The schema was written for a fresh database and is **not idempotent**. Do not run
it against a database that already contains data without checking first.

```bash
# Check what already exists (read-only)
psql "$DATABASE_URL" -f database/scripts/verify_schema.sql

# Fresh database only
psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql
```

If tables already exist, do not drop or reset them. Reconcile differences with a
new reviewed migration instead.

## Verifying from Node.js

```bash
cd backend/node_api
npm run db:check
```

`db:check` is read-only. It confirms the nine tables, required enums, and critical
columns are present.

## Provisioning the first System Admin

Admin self-registration is intentionally not exposed. Create the account with a
bcrypt hash and a documented manual insert:

```bash
cd backend/node_api
npm run hash-password -- "replace-with-a-strong-password"
```

Then, as a database operator:

```sql
INSERT INTO users (full_name, email, phone, password_hash, role)
VALUES (
  'System Admin',
  'admin@example.test',
  NULL,
  '<bcrypt-hash-from-the-script>',
  'admin'
);
```

The Node API only accepts `farmer` self-registration. System Admin accounts are
read-only in the API and cannot create, update, or delete records.
