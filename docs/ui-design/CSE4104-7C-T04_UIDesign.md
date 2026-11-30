# 1. Cover Page

# ShrimpGuard AI

## Week 05 — UI Design, Prototype & User Flow

**Course:** CSE4104  
**Assignment:** Week 05  
**Section:** 7C  
**Official Team Name:** CSE4104-7C-T04  
**Project Title:** ShrimpGuard AI — AI-Powered Shrimp Farm Water Quality & Environmental Risk Monitoring System  
**Supervisor:** Md. Riaz Mahmud, NUBTK  
**Document Version:** 1.0  
**Document Status:** Week 05 deliverable — UI demonstration and proposed development planning; implementation is planned, not complete  
**Date:** 30 November 2026

> **Academic integrity note:** This document reuses and extends verified Week 02, Week 03, and Week 04 project documentation. No Week 01 document exists in the workspace, and no Week 01 content is invented. The HTML prototype demonstrates UI only; it does not implement backend, database, Bluetooth, authentication, or Gemini behavior.

---

# 2. Team Information

| Role | Name | Student ID | GitHub |
|---|---|---|---|
| Team Leader | Shefa Hassan Shefa | 11230121166 | [shefa-dev](https://github.com/shefa-dev) |
| Team Member | Gourab Mondal | 11230321547 | [Grb-47](https://github.com/Grb-47) |
| Team Member | Shahreia Alam | 11230321561 | [shahreia](https://github.com/shahreia) |

- **Official Team Name:** CSE4104-7C-T04
- **Section:** 7C
- **Approved user roles:** Shrimp Farmer and System Admin only

---

# 3. Project Information

## 3.1 Project Overview

ShrimpGuard AI helps shrimp farmers monitor water quality and understand environmental risk. ESP32-connected sensors provide pH, dissolved oxygen, temperature, and salinity readings over Bluetooth to a Flutter mobile application. Ammonia is entered separately by the farmer from a manual test kit. A Node.js/Express API stores and retrieves application data in PostgreSQL, while an internal Python/FastAPI service performs rule-based environmental risk classification first. Google Gemini only generates Bengali explanation and recommendation text from the validated risk result.

## 3.2 Scope Guardrails Used for Week 05

| Area | Decision enforced in the prototype and this document |
|---|---|
| Clients | Shrimp Farmer uses a mobile-first Flutter experience; System Admin uses a desktop-oriented React.js monitoring dashboard. |
| Roles | Farmer and admin only. No officer role and no admin self-registration. |
| Admin permissions | Read-only monitoring. No create, edit, delete, suspend, mark-as-read, or other mutation control is shown on the admin dashboard. |
| Sensor source | pH, dissolved oxygen, temperature, and salinity are ESP32 sensor readings only. |
| Ammonia source | Ammonia is a separate manual test-kit entry by the farmer and is never shown as an ESP32 measurement. |
| Bluetooth | Labeled only as Bluetooth. The profile, service UUIDs, and payload format remain To Be Confirmed; no BLE or Classic assumption is made. |
| Risk decision | Python/FastAPI rules determine risk level, score, summary, and factors. Gemini does not decide or change risk. |
| Gemini output | Only `explanation_bn` and `recommendations_bn`, based on the validated result, with a visible unavailable/pending fallback state. |
| Safety | No disease diagnosis, chemical dosing, treatment prescription, invented thresholds, or unsupported sensor fields. |
| Data status | Every reading, chart, risk result, and Bengali output in the prototype is labeled illustrative/demo data. |
| Prototype status | HTML/CSS/JavaScript UI demonstration only; no live database, API, Bluetooth, authentication, or Gemini connection. |

## 3.3 Source Documents

| Source | Use in this document |
|---|---|
| [README.md](../../README.md) | Project identity, technology direction, and repository conventions |
| [Project Proposal](../proposal/CSE4104-7C-T04_Proposal.md) | Confirmed feature direction and stack |
| [System Architecture](../architecture/SYSTEM_ARCHITECTURE.md) | Hardware path, service boundaries, and failure handling |
| [Database Design](../architecture/DATABASE_DESIGN.md) | Entity relationships and table responsibilities |
| [Initial SQL Schema](../../database/schema/001_initial_schema.sql) | Canonical fields, enums, constraints, and nine-table boundary |
| [Software Requirements Specification](../srs/CSE4104-7C-T04_SRS.md) | FR-01 to FR-22, UC-01 to UC-12, scope limits |
| [Use Case Diagram](../srs/CSE4104-7C-T04_UseCaseDiagram.md) | Actor-use case mapping |
| [ER Diagram](../srs/CSE4104-7C-T04_ERDiagram.md) | Reused data model |
| [System Design](../system-design/CSE4104-7C-T04_SystemDesign.md) | Week 04 design decisions and API/service boundaries |
| [API Design](../system-design/CSE4104-7C-T04_APIDesign.md) | Read-only admin API boundary and planned endpoints |
| [AI Workflow](../system-design/CSE4104-7C-T04_AIWorkflow.md) | Rule-first Gemini boundary and fallback |

---

# 4. UI Prototype and Wireframe Screens

The Week 05 prototype is available at [`design/ui_prototype.html`](../../design/ui_prototype.html). It uses a screen switcher with all 12 screens and supports direct links such as `ui_prototype.html?screen=risk-analysis`.

Farmer screens are presented inside a mobile phone frame to reflect the intended Flutter application. The System Admin dashboard uses a separate desktop-oriented web shell with sidebar navigation and read-only monitoring tables.

All 12 screenshots listed below were generated from the verified rendered screen using Chrome headless and checked as valid PNG files. The originals are stored in [`design/screenshots/`](../../design/screenshots/).

## 4.1 Screen Catalogue and Screenshot Status

| # | Screen | Client | Traceability | Screenshot status |
|---|---|---|---|---|
| 01 | [Landing / Home Page](../../design/ui_prototype.html?screen=landing) | Public farmer-app intro | Supporting UI screen | Verified — [PNG](../../design/screenshots/01_landing.png) |
| 02 | [Login Page](../../design/ui_prototype.html?screen=login) | Farmer mobile | UC-02 · FR-02, FR-22 | Verified — [PNG](../../design/screenshots/02_login.png) |
| 03 | [Registration Page](../../design/ui_prototype.html?screen=register) | Farmer mobile | UC-01 · FR-01 | Verified — [PNG](../../design/screenshots/03_registration.png) |
| 04 | [Farmer Dashboard](../../design/ui_prototype.html?screen=farmer-dashboard) | Farmer mobile | Supporting authenticated screen; aggregates UC-04, UC-06, UC-08, UC-09, UC-11 | Verified — [PNG](../../design/screenshots/04_farmer_dashboard.png) |
| 05 | [User Profile Page](../../design/ui_prototype.html?screen=profile) | Farmer mobile | UC-03 · FR-03 | Verified — [PNG](../../design/screenshots/05_profile.png) |
| 06 | [Farm & Pond Management](../../design/ui_prototype.html?screen=farm-pond) | Farmer mobile | UC-04 · FR-04, FR-05 | Verified — [PNG](../../design/screenshots/06_farm_pond.png) |
| 07 | [ESP32 Bluetooth Sensor Reading](../../design/ui_prototype.html?screen=esp32-sensor) | Farmer mobile | UC-05, UC-06 · FR-06–FR-09, FR-11 | Verified — [PNG](../../design/screenshots/07_esp32_sensor.png) |
| 08 | [Manual Ammonia Test Kit Entry](../../design/ui_prototype.html?screen=manual-ammonia) | Farmer mobile | UC-07 · FR-10, FR-11 | Verified — [PNG](../../design/screenshots/08_manual_ammonia.png) |
| 09 | [Historical Readings & Charts](../../design/ui_prototype.html?screen=history-charts) | Farmer mobile | UC-08 · FR-12, FR-13 | Verified — [PNG](../../design/screenshots/09_history_charts.png) |
| 10 | [Risk Analysis & Bangla AI](../../design/ui_prototype.html?screen=risk-analysis) | Farmer mobile | UC-09, UC-10 · FR-14–FR-18 | Verified — [PNG](../../design/screenshots/10_risk_analysis.png) |
| 11 | [Notifications](../../design/ui_prototype.html?screen=notifications) | Farmer mobile | UC-11 · FR-19, FR-20 | Verified — [PNG](../../design/screenshots/11_notifications.png) |
| 12 | [System Admin Web Dashboard](../../design/ui_prototype.html?screen=admin-dashboard) | React web | UC-12 · FR-21, FR-22; read-only | Verified — [PNG](../../design/screenshots/12_admin_dashboard.png) |

## 4.2 Demo Data Labeling

The prototype shows a persistent banner stating that all readings, charts, risk levels, and Bengali AI text are illustrative/demo data. Sample values such as pH 6.8, dissolved oxygen 5.2, temperature 28.5, salinity 12.0, ammonia 0.25, risk score 55/100, and Bengali text are demonstration placeholders only. Units are shown as `TBC` because the source documents do not confirm final units. No safe range or threshold is displayed.

## 4.3 Risk and AI Screen Behavior

The risk screen separates two visually distinct areas:

1. **Calculated risk result** — labeled as Python FastAPI `rules-v0` demo output, with risk level, score, summary, and structured factors.
2. **Generated by Gemini** — labeled Bengali demo text for `explanation_bn` and `recommendations_bn`. The Bengali text gives only general verification, monitoring, and expert-consultation guidance.

A toggle demonstrates the Gemini-unavailable fallback: the rule-based result remains visible while Bengali text is marked unavailable/pending. No diagnosis, dose, medicine, chemical instruction, or invented measurement is shown.

---

# 5. User Flow Diagram

**Diagram source:** [`design/user_flow.mmd`](../../design/user_flow.mmd)

The Mermaid source defines three clear areas:

1. **Farmer mobile — Flutter:** public landing, registration/login, authenticated dashboard, profile, farm/pond management, ESP32 Bluetooth connection and sensor reading, separate manual ammonia entry, history/charts, risk request, report view, and in-app notifications.
2. **System Admin — React web dashboard:** admin login, read-only monitoring overview, farms/ponds, devices/readings, risk reports, notifications, filters/detail views, and an explicit end state with no farmer data modified.
3. **Node.js public API and internal services:** public `/api/v1` ownership and validation, PostgreSQL persistence, internal FastAPI rule-first analysis, Gemini Bengali text or fallback, stored risk report, optional in-app notification, and read-only monitoring responses.

No Mermaid renderer was available in the current environment, so no rendered diagram image is claimed. The Mermaid source is preserved for rendering with an approved tool later.

---

# 6. Proposed Week 06–11 Development Roadmap

> This roadmap is a proposal for team review, not a record of completed work. Dates and ownership are subject to team confirmation.

| Week | Proposed focus | Expected deliverables | Primary owner | Support |
|---|---|---|---|---|
| Week 06 | Database and authentication foundation | Apply version 001 schema locally; confirm migration workflow; implement farmer registration/login, password hashing, token/session handling, and ownership middleware in Node.js | Shefa Hassan Shefa | Gourab Mondal; all reviewers |
| Week 07 | Farms, ponds, devices, and reading paths | Farm/pond CRUD with ownership checks; ESP32 device registration; Bluetooth profile confirmation; sensor payload ingestion and manual ammonia ingestion kept in separate tables | Gourab Mondal | Shahreia Alam; Shefa Hassan Shefa |
| Week 08 | Flutter core workflows and history | Farmer dashboard, profile, farm/pond screens, device/sensor screen, manual ammonia screen, history list, and demo charts wired to implemented APIs | Shahreia Alam | Shefa Hassan Shefa |
| Week 09 | Rule-first risk analysis | Expert threshold configuration; FastAPI thresholds, trends, anomalies, classification; `not_configured`/`pending` states; Node.js risk report persistence | Gourab Mondal | Shefa Hassan Shefa |
| Week 10 | Bengali explanation and fallback | Gemini prompt policy, server-side key handling, validation of `explanation_bn` and `recommendations_bn`, safe fallback, and farmer risk-report display | Gourab Mondal | Shahreia Alam; all content reviewers |
| Week 11 | Read-only dashboard, notifications, and validation | React monitoring views using GET-only endpoints; in-app notification list/mark-read for farmer; integration tests; hardware bench checks; documentation and deployment preparation | Shahreia Alam | Shefa Hassan Shefa; Gourab Mondal |

## 6.1 Roadmap Dependencies and Exit Checkpoints

- Week 06 must establish ownership enforcement before any farmer data screen is connected.
- Week 07 must confirm the Bluetooth profile and payload before device integration is called complete.
- Weeks 09 and 10 must keep risk classification and Gemini text generation separate.
- Week 11 admin views must remain read-only; any admin mutation permission requires explicit team confirmation.
- Expert-validated thresholds, final units, notification trigger condition, cloud provider, and exact Gemini model remain open items.

---

# 7. Team Task Distribution

> Proposed distribution adapted from the Week 02 initial plan. Subject to team confirmation.

| Area | Primary owner | Support | Notes |
|---|---|---|---|
| Coordination, scope, and integration review | Shefa Hassan Shefa | All | Maintains milestone tracking, documentation consistency, and final review. |
| Node.js/Express API, auth, and ownership middleware | Shefa Hassan Shefa | Gourab Mondal | Public `/api/v1` surface only; no admin mutation endpoints. |
| PostgreSQL schema, migrations, indexes, and query review | Gourab Mondal | Shefa Hassan Shefa | Preserve the nine-table schema and append-only sensor readings. |
| ESP32 firmware, sensor integration, and Bluetooth payload | Gourab Mondal | Shahreia Alam | Board, pins, profile, and payload remain TBC until confirmed. |
| Python/FastAPI rule engine, trends, anomalies, and risk reports | Gourab Mondal | Shefa Hassan Shefa | Rule-first classification with `not_configured` and `pending` states. |
| Gemini Bengali layer and safe fallback | Gourab Mondal | Shahreia Alam; all | Server-side key only; general guidance; no diagnosis or dosing. |
| Flutter mobile screens, navigation, API client, and device UI | Shahreia Alam | Shefa Hassan Shefa | Mobile-first layout; farmer-only capabilities. |
| React.js read-only monitoring dashboard | Shahreia Alam | Gourab Mondal | Desktop-oriented layout; GET-only monitoring views. |
| Bengali UX/content review | Shahreia Alam | All | Reviews clarity, safety, and farmer-friendly wording. |
| Week 05 UI prototype, user flow, and documentation | All | Shefa Hassan Shefa | Week 05 contribution is documentation/prototype work, not implementation. |

**Shared responsibilities:** code review, weekly progress notes, testing, scope control, documentation updates when behavior changes, and ensuring no secrets are committed.

---

# 8. Final Technology Stack

| Layer | Technology / decision |
|---|---|
| Farmer client | Flutter mobile application |
| System Admin client | React.js web dashboard, desktop-oriented and read-only |
| Public application API | Node.js / Express under `/api/v1/` |
| Internal risk service | Python / FastAPI, internal `POST /analyze` and `GET /health` only |
| Database | PostgreSQL, canonical schema version 001 |
| AI explanation layer | Google Gemini API, server-side only; generates Bengali `explanation_bn` and `recommendations_bn` from validated risk results |
| Hardware | ESP32 with pH, dissolved oxygen, temperature, and salinity sensors; manual ammonia test kit |
| Device connectivity | Bluetooth; exact profile and payload To Be Confirmed |
| Future ML | Scikit-learn, future scope only |
| Charts | Chart package To Be Confirmed; Week 05 uses illustrative static SVG |
| Hosting | Cloud server; provider and topology To Be Confirmed |
| Week 05 prototype tooling | HTML, CSS, vanilla JavaScript, Mermaid source |
| Screenshot/PDF tooling | Chrome or Edge headless when available; Playwright only if already installed; no dependency installation in this work |

---

# 9. Prototype Limitations

1. All forms, navigation, charts, sensor values, connection states, risk results, and Bengali text are simulated.
2. No database, Node.js API, FastAPI service, Gemini API, or Bluetooth hardware is contacted.
3. No authentication session is created; the farmer dashboard is opened as a demonstration state.
4. The public Landing Page and authenticated Farmer Dashboard are visually and functionally separate.
5. The System Admin dashboard is read-only and does not expose farmer-data mutation.
6. Ammonia is never shown as an automatic sensor reading.
7. No real-time streaming is demonstrated; the sensor screen uses a manual demo collection action.
8. No Mermaid-rendered image is claimed in this environment.
9. Screenshots and PDF were generated only after DOM/file verification; Mermaid source remains the preserved diagram deliverable because no Mermaid renderer was available.

---

# 10. Screenshot and PDF Generation Status

The generation script is [`design/build_uidoc_pdf.py`](../../design/build_uidoc_pdf.py). The `--check`, `--screens`, `--pdf`, and `--all` modes were exercised with no dependency installation and no overwrite of existing output on rerun unless `--force` is supplied.

| Tool category | Status | Supported generation step actually used |
|---|---|---|
| Python 3.13 | Available | Ran the dependency-checking generation script |
| Google Chrome | Available | Used for all 12 headless screenshots and print-to-PDF |
| Microsoft Edge | Available | Fallback only; not needed because Chrome worked |
| Playwright | Not installed | Not used; no installation attempted |
| Python PDF libraries | Not installed | Not used; no installation attempted |
| Pandoc / wkhtmltopdf | Not installed | Not used |
| Mermaid CLI | Not installed | Mermaid source preserved; rendered diagram output not generated |

| Generated output | Location | Verification |
|---|---|---|
| 12 UI screenshots | [`design/screenshots/`](../../design/screenshots/) | Each screen's active DOM state was checked before capture; all 12 files are valid PNGs at 430x920 for public/farmer screens and 1440x1000 for the admin screen |
| Week 05 PDF | [`docs/ui-design/CSE4104-7C-T04_UIDesign.pdf`](CSE4104-7C-T04_UIDesign.pdf) | Generated by Chrome headless print-to-PDF and verified as a valid PDF; canonical location is `docs/ui-design/CSE4104-7C-T04_UIDesign.pdf` |

No rendered Mermaid image was generated because no Mermaid renderer was available. The Mermaid source remains the preserved user-flow artifact.

---

# 11. Open Items Requiring Team Confirmation

1. Confirm whether any Week 01 document exists outside this workspace.
2. Confirm exact admin data visibility and whether any admin mutation right is ever required.
3. Confirm expert-validated thresholds, scoring policy, units, and acceptable ranges before risk classification is treated as final.
4. Confirm the notification trigger condition for in-app notifications.
5. Confirm the ESP32 board, Bluetooth profile, service UUIDs, and payload schema.
6. Confirm Gemini model, prompt wording, final Bengali text, and output validation limits.
7. Confirm Flutter chart package, state-management approach, cloud provider, and deployment topology.
8. Confirm the proposed Week 06–11 roadmap and task distribution.

---

# 12. Final Quality Checklist

- All 12 required screens are present in [`design/ui_prototype.html`](../../design/ui_prototype.html).
- Every screen is reachable from the prototype screen switcher.
- Farmer and Admin layouts and navigation are separate.
- Admin dashboard contains no create, edit, delete, suspend, or mark-as-read control.
- ESP32 sensor readings and manual ammonia entries are separate screens and sources.
- Risk result and Gemini-generated Bengali text are visually separate.
- Gemini fallback state is included.
- No disease diagnosis, chemical dosing, treatment instruction, or invented threshold is shown.
- UI screens are mapped to existing FR/UC IDs or labeled supporting screens.
- Relative documentation links point to existing repository paths.
- All 12 screenshots and the Week 05 PDF were generated and verified.
