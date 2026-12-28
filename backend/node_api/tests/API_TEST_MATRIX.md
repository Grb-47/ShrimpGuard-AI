# Week 06 API Test Matrix

Team: CSE4104-7C-T04

Automated coverage in this repository:

- `npm test` runs unit tests for validation/mapping and HTTP smoke tests for auth,
  role separation, error shape, and request validation. It does not require a
  live database.
- `tests/postman/ShrimpGuard_Week06.postman_collection.json` exercises the
  database-backed flows in order. It requires a running Node API, PostgreSQL,
  and (optionally) the FastAPI risk service.

| # | Method | Endpoint | Auth | Expected success | Expected failures | Coverage |
|---|---|---|---|---|---|---|
| 1 | GET | `/api/v1/health` | None | `200`, database state | — | Smoke |
| 2 | POST | `/api/v1/auth/register` | None | `201` | `409` duplicate, `422` invalid body/role | Smoke + Postman |
| 3 | POST | `/api/v1/auth/login` | None | `200` token | `401`, `422` | Postman |
| 4 | GET | `/api/v1/farmers/me` | Farmer | `200` profile | `401`, `404` | Smoke + Postman |
| 5 | PUT | `/api/v1/farmers/me` | Farmer | `200` | `401`, `422` | Postman |
| 6 | GET | `/api/v1/farms` | Farmer | `200` items | `401` | Smoke + Postman |
| 7 | POST | `/api/v1/farms` | Farmer | `201` | `401`, `422` | Postman |
| 8 | GET | `/api/v1/farms/{id}` | Farmer | `200` | `401`, `404` | Postman |
| 9 | PUT | `/api/v1/farms/{id}` | Farmer | `200` | `401`, `404`, `422` | Postman |
| 10 | DELETE | `/api/v1/farms/{id}` | Farmer | `204` | `401`, `404` | Postman |
| 11 | GET | `/api/v1/ponds` | Farmer | `200` items | `401`, `403` | Postman |
| 12 | POST | `/api/v1/ponds` | Farmer | `201` | `401`, `403`, `422` | Postman |
| 13 | GET | `/api/v1/ponds/{id}` | Farmer | `200` | `401`, `404` | Postman |
| 14 | PUT | `/api/v1/ponds/{id}` | Farmer | `200` | `401`, `404`, `422` | Postman |
| 15 | DELETE | `/api/v1/ponds/{id}` | Farmer | `204` | `401`, `404` | Postman |
| 16 | GET | `/api/v1/devices` | Farmer | `200` items | `401`, `403` | Postman |
| 17 | POST | `/api/v1/devices` | Farmer | `201` | `401`, `403`, `409`, `422` | Postman |
| 18 | GET | `/api/v1/devices/{id}` | Farmer | `200` | `401`, `404` | Postman |
| 19 | POST | `/api/v1/readings` | Farmer | `201` items | `400`, `401`, `403`, `422` | Postman |
| 20 | GET | `/api/v1/readings/history` | Farmer | `200` items | `401`, `403` | Postman |
| 21 | POST | `/api/v1/readings/manual` | Farmer | `201` | `401`, `403`, `422` | Postman |
| 22 | GET | `/api/v1/manual-test-readings` | Farmer | `200` items | `401`, `403` | Postman |
| 23 | POST | `/api/v1/risk/analyze` | Farmer | `200` `ok`/`pending`/`not_configured` | `401`, `403`, `422` | Smoke + Postman |
| 24 | GET | `/api/v1/risk/reports` | Farmer | `200` items | `401`, `403` | Postman |
| 25 | GET | `/api/v1/risk/reports/{id}` | Farmer | `200` + `aiTextStatus` | `401`, `404` | Postman |
| 26 | GET | `/api/v1/notifications` | Farmer | `200` items | `401` | Postman |
| 27 | PATCH | `/api/v1/notifications/{id}/read` | Farmer | `200` | `401`, `404` | Postman |
| 28 | GET | `/api/v1/admin/monitoring/summary` | Admin | `200` counts | `401`, `403` | Smoke + Postman |
| 29 | GET | `/api/v1/admin/monitoring/farms` | Admin | `200` items | `401`, `403` | Postman |
| 30 | GET | `/api/v1/admin/monitoring/ponds` | Admin | `200` items | `401`, `403` | Postman |
| 31 | GET | `/api/v1/admin/monitoring/devices` | Admin | `200` items | `401`, `403` | Postman |
| 32 | GET | `/api/v1/admin/monitoring/readings` | Admin | `200` items | `400`, `401`, `403`, `404` | Postman |
| 33 | GET | `/api/v1/admin/monitoring/risk-reports` | Admin | `200` items | `401`, `403` | Postman |
| 34 | GET | `/api/v1/admin/monitoring/notifications` | Admin | `200` items | `401`, `403` | Postman |

## Negative cases covered automatically

- Missing bearer token on protected routes returns `401` with
  `error.code = "UNAUTHORIZED"`.
- Farmer token on admin routes returns `403` with `error.code = "FORBIDDEN"`.
- Farmer registration with a `role` field is rejected with `422` (no admin
  self-registration).
- Sensor batch containing `ammonia` or `turbidity` is rejected with `422`.
- Invalid `pondId` on risk analysis returns `422`.
- Unknown routes return the nested `404` error shape.

## Environment-dependent cases (not automated here)

- Live PostgreSQL persistence, ownership checks, cascades, and notification
  creation. These require a configured `DATABASE_URL`; run the Postman
  collection against a seeded database.
- Real Gemini output. Without `GEMINI_API_KEY` and a confirmed `GEMINI_MODEL`,
  the risk service correctly returns `explanation_bn = null` and
  `recommendations_bn = null`; rule-based fields are unaffected.
