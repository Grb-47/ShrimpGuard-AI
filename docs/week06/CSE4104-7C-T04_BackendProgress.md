# ShrimpGuard AI — Week 06 Backend Progress Report

## Project Title

**ShrimpGuard AI — Smart Shrimp Farm Water-Quality Monitoring and Risk Alert System**

## Team Information

| Field | Details |
|---|---|
| Team | CSE4104-7C-T04 (Section 7C) |
| Course | CSE4104 |
| Supervisor | Md. Riaz Mahmud, NUBTK |
| GitHub Repository Link | https://github.com/Grb-47/ShrimpGuard-AI |

| Member | Student ID | Week 06 focus |
|---|---|---|
| Shefa Hassan Shefa (Leader) | 11230121166 | API integration, risk-service contract, verification |
| Gourab Mondal | 11230321547 | Node.js API, authentication, database mapping |
| Shahreia Alam | 11230321561 | FastAPI risk service, Gemini safety, documentation |

---

## 1. Week 06 Objective and Scope

This report documents the Week 06 backend implementation progress for ShrimpGuard AI. The work follows the approved Week 02–04 SRS, System Design, ER Diagram, and canonical SQL schema as the source of truth.

Scope completed in code (implementation logic not modified by this document update):

1. Canonical PostgreSQL schema alignment verified (no schema changes required).
2. Node.js/Express endpoints implemented for authentication, farmer resources, sensor/manual readings, risk analysis, notifications, and read-only System Admin monitoring.
3. Rule-first risk flow implemented with Gemini Bengali explanation/recommendation safety layer and safe fallback.
4. Automated verification, read-only database verification tooling, and Postman collection added.

Constraints followed:

- No table, column, role, or threshold was invented; `database/schema/001_initial_schema.sql` and `database/migrations/001_initial_schema.sql` were not modified.
- Approved roles remain strictly **Shrimp Farmer** and **System Admin**. No `Officer` role, no admin self-registration, and no admin write/delete endpoint was added.
- Gemini is explanation-only: rule engine classifies first; Gemini never changes risk level and is blocked from dosing/medication/diagnosis/treatment instructions.
- Public clients never call FastAPI directly and never receive the Gemini key.
- No destructive database command was run. No live DB/API/auth screenshot or live test result is fabricated.

---

## Backend Technology Stack

| Layer | Technology | Notes (from repository / environment) |
|---|---|---|
| Backend API | Node.js, Express.js (ES modules) | Node.js API in `backend/node_api/src/` (`app.js`, route/controller/service structure) |
| Database | PostgreSQL (canonical schema) | Access via `pg` driver; schema is the Week 04 canonical SQL (not modified) |
| Authentication | JWT (`jsonwebtoken`) + bcrypt (`bcryptjs`) | Bearer token auth; configurable `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS` |
| Validation | Zod | Request body/query/path validation with strict schemas |
| Security/middleware | Helmet, CORS, centralized error handler | CORS origin configurable; nested JSON error responses |
| Risk analysis service | Python, FastAPI, Pydantic | Internal `/analyze` service (`risk-analysis/python_service/app/`) |
| AI explanation layer | Google Gemini (optional, safety-filtered) | Rule-first; Gemini used only after valid rule result; safe fallback to null text |
| API testing/tooling | Node built-in test runner (`npm test`), Postman collection, db-check/hash-password scripts | Read-only DB check and bcrypt hash helper included |
| PDF generation (this report) | Python script + Chrome/Edge headless (Playwright fallback supported) | `design/build_backend_progress_pdf.py` |

Environment observed during Week 06 work (not a runtime claim for team machines): Node.js v26.2.0, npm 11.13.0, Python 3.13.17, pip 26.2.2. PostgreSQL server/`psql`/Docker were not available locally in that environment.

---

## Database Design Summary

The canonical PostgreSQL schema (`database/schema/001_initial_schema.sql`, Version 001) contains **9 tables** and 7 enums. No schema change was required.

### Tables (9)

`users`, `farms`, `ponds`, `devices`, `sensors`, `sensor_readings`, `manual_test_readings`, `risk_reports`, `notifications`.

### Primary keys, foreign keys, and relationships

| Table | Primary key | Foreign keys / relationships |
|---|---|---|
| `users` | `id` UUID (`gen_random_uuid()`) | Parent of `farms.user_id`; referenced by `manual_test_readings.recorded_by` (`SET NULL`); referenced by `notifications.user_id` (`CASCADE`) |
| `farms` | `id` UUID | `user_id -> users.id` (`ON DELETE CASCADE`); one farmer owns many farms |
| `ponds` | `id` UUID | `farm_id -> farms.id` (`CASCADE`); one farm has many ponds; parent of devices/manual readings/risk reports |
| `devices` | `id` UUID | `pond_id -> ponds.id` (`CASCADE`); one pond has many devices |
| `sensors` | `id` UUID | `device_id -> devices.id` (`CASCADE`); one device has many sensors |
| `sensor_readings` | `id` BIGSERIAL | `sensor_id -> sensors.id` (`CASCADE`); many time-series readings per sensor |
| `manual_test_readings` | `id` UUID | `pond_id -> ponds.id` (`CASCADE`), `recorded_by -> users.id` (`SET NULL`) |
| `risk_reports` | `id` UUID | `pond_id -> ponds.id` (`CASCADE`); many reports per pond |
| `notifications` | `id` UUID | `user_id -> users.id` (`CASCADE`), `pond_id -> ponds.id` (`SET NULL`), `risk_report_id -> risk_reports.id` (`SET NULL`) |

Relationship summary: `users (1) -> farms (many) -> ponds (many) -> devices (many) -> sensors (many) -> sensor_readings (many)`. Ponds also own `manual_test_readings` and `risk_reports`; notifications are user-facing records linked to user and optionally pond/risk report.

### Constraints, validations, and integrity

- **Enums:** `user_role` (`farmer`,`admin`), `pond_status`, `device_status`, `sensor_type` (`ph`,`dissolved_oxygen`,`temperature`,`salinity`,`turbidity`), `reading_quality`, `risk_level`, `notification_channel`.
- **Uniqueness:** `users.email` UNIQUE; `devices.device_serial` UNIQUE; `sensors(device_id, sensor_type)` UNIQUE (`uq_sensors_device_type`).
- **NOT NULL / defaults:** required IDs/names/roles/statuses/timestamps; defaults for role/status/quality/channel/flags/timestamps; `risk_reports.factors` defaults to `{}` JSONB.
- **Checks:** `farms.area >= 0`, `ponds.area >= 0`, `ponds.depth >= 0` (nullable), `risk_reports.risk_score` between 0 and 100 (nullable).
- **Timestamps/trigger:** `created_at`/`updated_at` on core entities; `set_updated_at()` trigger updates `updated_at` on users/farms/ponds/devices/sensors.
- **Indexes:** ownership/time indexes including farm user, pond farm, device pond, sensor device, sensor reading time, manual reading pond/time, risk report pond/time/level, notification user-read-time.

### Separation of ESP32 sensor readings vs. manual ammonia test-kit readings

| Aspect | ESP32 / automated sensor readings | Manual ammonia test-kit readings |
|---|---|---|
| Table | `sensor_readings` | `manual_test_readings` |
| Source path | Device -> Sensor -> Sensor reading (`devices`, `sensors`, `sensor_readings`) | Pond-level manual entry (`pond_id`) recorded by a user (`recorded_by`) |
| Parameters | Sensor types for device-linked sensors: `ph`, `dissolved_oxygen`, `temperature`, `salinity` (schema also reserves `turbidity`; API ingestion accepts the 4 operational sensor types) | `parameter = 'ammonia'` (manual test-kit entry) |
| Value/metadata | `value`, `quality_flag`, `recorded_at`, sensor unit via `sensors.unit` | `value`, `unit` (required), `test_kit_name`, `notes`, `recorded_at`, `recorded_by` |
| Purpose | Automated pond telemetry from ESP32-connected sensors | Human-entered ammonia measurement from external test kit (separate from sensor telemetry) |

This separation is preserved in both schema and API validation: sensor ingestion rejects `ammonia`/`turbidity`; manual reading endpoint accepts only `ammonia`.

---

## Implemented APIs

Base prefix: `/api/v1/`. JSON uses camelCase. Protected routes require `Authorization: Bearer <JWT>`.

| Area | Method & path | Auth | Status / notes |
|---|---|---|---|
| Health | `GET /health` | Public | Implemented |
| Auth | `POST /auth/register` | Public | Implemented (farmer registration only) |
| Auth | `POST /auth/login` | Public | Implemented (JWT issued) |
| Profile | `GET /farmers/me` | Farmer | Implemented |
| Profile | `PUT /farmers/me` | Farmer | Implemented |
| Farms | `GET /farms`, `POST /farms` | Farmer | Implemented (ownership-scoped) |
| Farms | `GET /farms/{id}`, `PUT /farms/{id}`, `DELETE /farms/{id}` | Farmer | Implemented |
| Ponds | `GET /ponds`, `POST /ponds` | Farmer | Implemented (ownership-scoped) |
| Ponds | `GET /ponds/{id}`, `PUT /ponds/{id}`, `DELETE /ponds/{id}` | Farmer | Implemented |
| Devices | `GET /devices`, `POST /devices` | Farmer | Implemented; device registration creates 4 standard sensor rows (assumption flagged) |
| Devices | `GET /devices/{id}` | Farmer | Implemented |
| Sensor readings | `POST /readings` | Farmer | Implemented; accepts only `ph`, `dissolved_oxygen`, `temperature`, `salinity` |
| Sensor readings | `GET /readings/history` | Farmer | Implemented |
| Manual readings | `POST /readings/manual` | Farmer | Implemented; accepts only `ammonia` |
| Manual readings | `GET /manual-test-readings` | Farmer | Implemented |
| Risk | `POST /risk/analyze` | Farmer | Implemented; calls internal FastAPI, stores report/notification on `ok` |
| Risk | `GET /risk/reports`, `GET /risk/reports/{id}` | Farmer | Implemented |
| Notifications | `GET /notifications` | Farmer | Implemented |
| Notifications | `PATCH /notifications/{id}/read` | Farmer | Implemented |
| Admin monitoring | `GET /admin/monitoring/summary` | Admin | Implemented, read-only |
| Admin monitoring | `GET /admin/monitoring/farms` | Admin | Implemented, read-only |
| Admin monitoring | `GET /admin/monitoring/ponds` | Admin | Implemented, read-only |
| Admin monitoring | `GET /admin/monitoring/devices` | Admin | Implemented, read-only |
| Admin monitoring | `GET /admin/monitoring/readings` | Admin | Implemented, read-only |
| Admin monitoring | `GET /admin/monitoring/risk-reports` | Admin | Implemented, read-only |
| Admin monitoring | `GET /admin/monitoring/notifications` | Admin | Implemented, read-only |

Notes: `[PROPOSED]` endpoints from the API design were implemented as approved but still require team confirmation before Week 07 client integration. Farmer routes enforce ownership; admin routes are GET-only.

---

## Authentication Workflow

### Registration (Farmer)

- Endpoint: `POST /api/v1/auth/register` (public).
- Zod validates input (`fullName`, `email`, `phone`, `password`) with strict schema.
- Email is normalized (lowercased). Duplicate email returns conflict.
- Password is hashed with bcrypt using configurable cost factor (`BCRYPT_SALT_ROUNDS`).
- User is inserted with `role = 'farmer'` only.
- A client-supplied `role` is rejected (`422`) to prevent admin self-registration.

### Login

- Endpoint: `POST /api/v1/auth/login` (public).
- Zod validates credentials.
- User is looked up by normalized email; bcrypt compares password.
- On success, JWT access token is signed with payload containing `sub` (user id), `role`, and `email`; token type `Bearer`; expiry from `JWT_EXPIRES_IN` (configured in env).
- Invalid credentials return `401` (no user-enumeration detail).

### JWT token handling

- Protected requests send `Authorization: Bearer <token>`.
- `requireAuth` middleware extracts/verifies token using `JWT_SECRET`, checks known roles, and attaches `req.user` (`id`, `role`, `email`).
- Missing/invalid/expired token returns `401` with nested error code `UNAUTHORIZED`.

### Role enforcement (Farmer vs. strictly read-only Admin)

- `requireRole(...)` enforces allowed roles per route.
- **Farmer:** can access own profile/resources and submit/read own farm/pond/device/reading/risk/notification data. Controllers/services apply ownership predicates so a farmer cannot read or mutate another farmer's data.
- **System Admin:** can access only `/api/v1/admin/monitoring/*` GET endpoints for read-only visibility. No admin mutation endpoint exists (no POST/PUT/PATCH/DELETE for admin). No admin self-registration endpoint exists.
- Admin provisioning is manual (bcrypt hash helper + documented SQL), not public API registration.

---

## Current Development Progress & Error Handling

### Current development progress

| Item | Status | Evidence / note |
|---|---|---|
| Canonical schema alignment (9 tables) | Complete | Schema reviewed; no change needed; read-only verify scripts added |
| Node/Express API endpoints | Implemented in code | Routes/controllers/services present for auth, farmer resources, readings, risk, notifications, admin monitoring |
| Auth (bcrypt + JWT + role enforcement) | Implemented in code | `auth.controller.js`, `middleware/auth.js`, strict registration schema |
| Risk integration (Node -> FastAPI) | Implemented in code | `riskReport.service.js` / `riskClient.service.js` flow; stores report/notification on `ok` |
| Gemini safety fallback | Implemented in code | Rule-first; Gemini text validated/filtered; fallback keeps rule result |
| Automated tests (unit + HTTP smoke) | Passed (local run reported in Week 06 work log) | `npm test` — 27 passed, 0 failed (no live DB required) |
| Syntax/compile/import checks | Passed (local) | Node `--check`, Python compile/import checks passed |
| Postman collection / API test matrix | Present | `backend/node_api/tests/postman/`, `tests/API_TEST_MATRIX.md` |
| Database-backed live flows (PostgreSQL) | Pending manual verification | PostgreSQL/`psql`/Docker not available locally; not executed |
| Real Gemini output | Pending manual verification | Requires configured `GEMINI_API_KEY` and confirmed `GEMINI_MODEL`; not executed |
| Live screenshots (DB/API/auth) | Pending manual capture | No real screenshots captured yet; see Screenshots section |

### Error handling

- **Centralized error shape (nested):**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "path": "pondId", "message": "Invalid uuid" }]
  }
}
```

- **Validation:** Zod schemas validate body/query/path before DB access; strict schemas reject unknown fields (e.g., injected `role`); sensor/manual parameter rules enforced (`ammonia`/`turbidity` rejected for sensor ingestion; manual accepts only `ammonia`).
- **Auth/errors:** missing/invalid token -> `401 UNAUTHORIZED`; wrong role/ownership violation -> `403 FORBIDDEN`; missing resource -> `404`; duplicate/conflict -> `409`; invalid input -> `422`.
- **Risk service resilience:** ownership checked before analysis; FastAPI called internally only; transient/unavailable risk service returns safe pending/not-configured style result (no fabricated report row for `pending`/`not_configured` because `risk_reports.risk_level` is NOT NULL); invalid risk-service result mapped to controlled error.
- **Gemini safety:** Gemini called only after valid rule result; output must be strict JSON Bengali-safe fields; blocked/invalid/non-Bengali/unsafe content is rejected; on failure/unavailable fields become `null` and rule-based risk result remains unchanged.
- **Operational safety:** no destructive DB command; no secrets committed; public clients do not call FastAPI directly.

---

## Screenshots of Backend Progress

The following 10 real screenshots were captured from the running backend, PostgreSQL database, workspace, and GitHub repository. All files are stored in `docs/week06/screenshots/`. **No screenshot is fabricated.**

### Database Tables

![PostgreSQL database tables created from the canonical schema, listing the nine tables: users, farms, ponds, devices, sensors, sensor_readings, manual_test_readings, risk_reports, and notifications.](screenshots/db_tables.png)

### Authentication Process

![Authentication process (1 of 2): farmer registration through POST /api/v1/auth/register, showing request validation and successful account creation with a bcrypt-hashed password.](screenshots/auth_process_1.png)

![Authentication process (2 of 2): login through POST /api/v1/auth/login, showing the issued JWT bearer token for authenticated requests.](screenshots/auth_process_2.png)

### API Testing Results

![API test results (1 of 5): real request and response outcomes captured from the running Node.js/Express backend.](screenshots/api_test_results_1.png)

![API test results (2 of 5): additional endpoint results from the real backend test run.](screenshots/api_test_results_2.png)

![API test results (3 of 5): continued endpoint results from the real backend test run.](screenshots/api_test_results_3.png)

![API test results (4 of 5): protected-route results exercised with an authenticated request.](screenshots/api_test_results_4.png)

![API test results (5 of 5): final endpoint results from the real backend test run.](screenshots/api_test_results_5.png)

### Backend Folder Structure

![Backend folder structure showing the Node.js/Express API, the FastAPI risk-analysis service, and the database schema and migration directories in the workspace.](screenshots/backend_folder_structure.png)

### GitHub Repository

![GitHub repository page for the ShrimpGuard AI project at https://github.com/Grb-47/ShrimpGuard-AI.](screenshots/github_repository.png)

---

## Manual Verification Steps (for live DB/API/auth screenshots)

1. Start PostgreSQL locally and create the database.
2. Apply canonical schema (no schema edits): `psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql`
3. Run `cd backend/node_api && npm run db:check` (expect pass with configured DB).
4. Copy `.env.example` to `.env`; set `DATABASE_URL` and a long `JWT_SECRET`.
5. Provision first admin manually: `npm run hash-password -- "strong-password"` then run documented SQL.
6. Start Node.js API: `npm run dev` (in `backend/node_api`).
7. Start FastAPI risk service: `.venv\Scripts\python -m uvicorn app.main:app --port 8000` (in `risk-analysis/python_service`).
8. Import `backend/node_api/tests/postman/` collection into Postman and run in order.
9. Capture the 5 required screenshots from real outputs and save them under `docs/week06/screenshots/`.

---

## Deliverables

| Path | Description |
|---|---|
| `backend/node_api/src/` | Implemented Express API |
| `backend/node_api/src/validators/schemas.js` | Request validation schemas |
| `backend/node_api/src/services/riskReport.service.js` | Risk orchestration and persistence |
| `backend/node_api/scripts/db-check.js` | Read-only schema verification |
| `backend/node_api/scripts/hash-password.js` | Admin password hash helper |
| `backend/node_api/tests/` | Unit tests, HTTP smoke tests, Postman collection, test matrix |
| `database/scripts/verify_schema.sql` | Read-only SQL verification |
| `database/README.md` | Safe database and admin provisioning notes |
| `risk-analysis/python_service/app/` | Rule-first FastAPI service with Gemini safety layer |
| `docs/week06/CSE4104-7C-T04_BackendProgress.md` | This report |
| `docs/week06/CSE4104-7C-T04_BackendProgress.pdf` | PDF version of this report |
| `design/build_backend_progress_pdf.py` | PDF regeneration script for this report |

---

## Known Limitations / Open Items

1. **No local PostgreSQL runtime in the reported environment:** DB-backed endpoint behavior/cascades/ownership/notification creation not executed there; run Postman against a configured DB.
2. **Real Gemini call untested:** `GEMINI_MODEL` must be confirmed before enabling live generation; fallback path is implemented.
3. **Thresholds still unconfigured:** `not_configured` remains correct until expert-validated values are supplied.
4. **`[PROPOSED]` endpoints:** implemented as approved but need team confirmation before Week 07 integration.
5. **Client contract mismatch:** existing Flutter/React skeletons expect snake_case/top-level message in places; approved API uses camelCase + nested error object (clients to be updated in integration week).
6. **Notification condition:** default minimum level `high` (configurable); final policy To Be Confirmed.
7. **Sensor provisioning assumption:** registering a device creates four standard sensor rows (`ph`, `dissolved_oxygen`, `temperature`, `salinity`) with units unset (TBC).
8. **No rate limiting or refresh tokens:** not specified in approved design; not added.
