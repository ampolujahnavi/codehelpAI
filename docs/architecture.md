# CodeGuard AI — System Architecture

## Overview
CodeGuard AI is a modular full-stack static code quality and vulnerability detection platform. Uploaded or pasted source code is treated strictly as untrusted text data and is **never executed, compiled, or evaluated**.

## High-Level Component Architecture

```
+-----------------------+       HTTPS / REST + JWT       +--------------------------------+
|  React 18 Frontend    | <----------------------------> |  Django REST Framework API     |
|  (Vite + Recharts +   |                                |  - accounts (Auth & Profile)   |
|   Axios + Router)     |                                |  - analysis (Submit & Detect)  |
+-----------------------+                                |  - reports (History, Export)   |
                                                         |  - dashboard (Live Metrics)    |
                                                         +---------------+----------------+
                                                                         |
                              +------------------------------------------+------------------------------------------+
                              |                                                                                     |
                              v                                                                                     v
              +-------------------------------+                                                   +---------------------------------+
              |  Static Analysis Engine       |                                                   |  MySQL 8.0 Database             |
              |  backend/analyzers/           |                                                   |  Database: codeguard_ai         |
              |  - PythonAnalyzer             |                                                   |  - cg_users                     |
              |  - JavaScriptAnalyzer         |                                                   |  - cg_analyses                  |
              |  - JavaAnalyzer               |                                                   |  - cg_findings                  |
              |  - CAnalyzer                  |                                                   |  - cg_analyzer_executions       |
              |  - CppAnalyzer                |                                                   +---------------------------------+
              +---------------+---------------+
                              |
                              v
              +-------------------------------+
              |  Isolated Analyzer Worker     |
              |  - Per-scan Temp Workspace    |
              |  - Secret-Stripped Env        |
              |  - Subprocess Timeouts        |
              |  - Optional Docker --net=none |
              |  - Pinned Configs & Rules     |
              |  - Pylint / Bandit / ESLint / |
              |    Semgrep                    |
              +-------------------------------+
```

## Processing Workflow
1. **Submission & Validation (`analysis/views.py` + `analyzers/language_detector.py`)**:
   - Validates file size (`MAX_UPLOAD_SIZE_BYTES`), extension allowlist, non-empty content, null bytes (rejects binaries), and language consistency.
2. **Isolated Execution (`analyzers/worker_runner.py`)**:
   - Creates a temporary directory (`codeguard_iso_*`), writes the single source file as UTF-8 text, strips secret environment variables (`DB_PASSWORD`, `DJANGO_SECRET_KEY`, `AI_API_KEY`), disables Semgrep metrics/version checks, and runs static analyzers with strict timeouts.
   - Guarantees temporary directory deletion in a `finally` block.
   - Supports containerized isolation via `ANALYZER_EXECUTION_MODE=docker` using `analyzer_worker/Dockerfile` (`--network=none --read-only --memory=512m --cpus=1.0 --cap-drop=ALL`).
3. **Output Parsing & Normalization (`analyzers/parsers.py` + `analyzers/router.py`)**:
   - Dedicated parsers for Pylint (`json2`), Bandit (`json`), ESLint (`json`), and Semgrep (`json`).
   - Normalizes severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), deduplicates findings, preserves original rule IDs and messages, and distinguishes tool-provided fixes from general guidance.
4. **Persistence & Authorization (`reports/models.py`)**:
   - Atomically persists `Analysis`, `Finding`, and `AnalyzerExecution` rows in **MySQL 8.0** (`codeguard_ai`).
   - Every report, comparison, export, and dashboard query filters strictly by `user=request.user`.
5. **Optional AI Explanation (`reports/ai_service.py`)**:
   - Disabled by default; core static analysis runs 100% offline without an AI key.
   - When enabled (`AI_EXPLANATION_ENABLED=True`), sends only the selected finding's metadata and code snippet (never full projects) and stores explanations separately from original findings.
