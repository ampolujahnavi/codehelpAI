# CodeGuard AI — Intelligent Code Quality & Bug Detection Platform

CodeGuard AI is a full-stack static code analysis platform built with **React.js**, **Django REST Framework**, and **MySQL 8.0**, integrating **Pylint**, **Bandit**, **ESLint**, and **Semgrep**.

> **Security Guarantee:** CodeGuard AI performs strictly static analysis. Uploaded or pasted source code is never executed, compiled, or evaluated.

---

## Key Features
- **5 Supported Languages**:
  - **Python** (`.py`) &rarr; Pylint + Bandit
  - **JavaScript** (`.js`, `.jsx`) &rarr; ESLint + Semgrep
  - **Java** (`.java`) &rarr; Semgrep
  - **C** (`.c`) &rarr; Semgrep
  - **C++** (`.cpp`, `.cc`, `.cxx`) &rarr; Semgrep
- **Dual Submission**: Drag-and-drop file upload (with automatic extension detection & mismatch checks) or direct code paste.
- **Normalized Reports**: Unified Critical / High / Medium / Low severities, exact line numbers, rule IDs, safe code snippets, suggested fixes, filterable & sortable findings, and JSON export.
- **MySQL-Backed Dashboard & History**: Real database-driven KPIs, Recharts severity/language/timeline visualizations, report comparison, and user-isolated history.
- **Optional AI Tutor**: Beginner-friendly explanations for individual findings when configured via environment variables (core platform works 100% without an AI key).

---

## Project Structure
- `frontend/` — React 18 + Vite + Axios + React Router + Recharts UI
- `backend/` — Django 5 + DRF (`accounts`, `analysis`, `analyzers`, `reports`, `dashboard`)
- `analyzer_worker/` — Isolated ESLint dependencies, pinned configs, offline Semgrep YAML rules, and `Dockerfile`
- `database/create_database.sql` — MySQL 8.0 `codeguard_ai` creation script
- `docs/` — Architecture, MySQL design, API reference, installation, and testing docs
- `tests/` — Sample source files and standalone analyzer verification suite

See [docs/installation_guide.md](docs/installation_guide.md) to get started.
