# CodeGuard AI — REST API Documentation

Base URL: `http://127.0.0.1:8000/api`

Authentication: JWT Bearer Token (`Authorization: Bearer <access_token>`)

---

## Health
- `GET /health/` — Public health check confirming API and MySQL connectivity.

## Authentication & Profile (`/api/auth/`)
- `POST /auth/register/` — Register a new user (`full_name`, `email`, `username`, `password`, `confirm_password`). Returns user + JWT tokens.
- `POST /auth/login/` — Authenticate via email or username (`identifier`, `password`). Returns user + JWT tokens.
- `POST /auth/logout/` — Blacklist refresh token (`refresh`). Requires auth.
- `POST /auth/refresh/` — Obtain a new access token (`refresh`).
- `GET /auth/profile/` — Retrieve authenticated user profile.
- `PATCH /auth/profile/` — Update `full_name`, `email`, or `username`.
- `POST /auth/change-password/` — Update password (`current_password`, `new_password`, `confirm_new_password`).
- `POST /auth/forgot-password/` — Request password reset token (`email`).
- `POST /auth/reset-password/` — Confirm password reset (`uid`, `token`, `new_password`, `confirm_new_password`).

## Code Analysis (`/api/analysis/`)
- `GET /analysis/languages/` — Public metadata of supported languages, extensions, analyzers, max upload size, and AI availability.
- `POST /analysis/detect-language/` — Detect language from `filename`. Requires auth.
- `POST /analysis/submit/` — Submit either multipart `file` (+ optional `language`) or JSON `{ code, language, filename }`. Runs static analysis and persists report in MySQL.

## Reports & History (`/api/reports/`)
- `GET /reports/` — Paginated list of authenticated user's reports. Supports query params `q`, `language`, `status`, `severity`, `page`.
- `GET /reports/<analysis_id>/` — Retrieve full report with normalized `findings` and `tool_executions`. Strictly scoped to owning user.
- `DELETE /reports/<analysis_id>/` — Delete owning user's report from MySQL.
- `GET /reports/<analysis_id>/export/` — Download report as a `.json` attachment.
- `GET /reports/compare/?left=<id1>&right=<id2>` — Compare resolved, new, and unchanged findings between two reports owned by the user.
- `POST /reports/<analysis_id>/findings/<finding_id>/explain/` — Request optional AI-generated explanation for a single finding.

## Dashboard (`/api/dashboard/`)
- `GET /dashboard/summary/` — Real MySQL-aggregated totals, severity counts, language breakdown, activity over time, and latest 5 reports for the authenticated user.
