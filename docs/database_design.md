# CodeGuard AI — MySQL Database Design

## Mandatory Database Policy
- **Engine**: MySQL 8.0+ (`django.db.backends.mysql` via `mysqlclient`)
- **Database Name**: `codeguard_ai`
- **Charset / Collation**: `utf8mb4` / `utf8mb4_unicode_ci`
- **Strict SQL Mode**: `STRICT_TRANS_TABLES`
- **No Fallback**: SQLite and PostgreSQL are intentionally excluded.

## Entity Relationship Diagram

```
cg_users (1) ────────< (N) cg_analyses (1) ────────< (N) cg_findings
                                │
                                └────────< (N) cg_analyzer_executions
```

## Tables

### 1. `cg_users` (`accounts.User`)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `BIGINT` | PK, Auto-increment | User ID |
| `full_name` | `VARCHAR(150)` | NOT NULL | Display name |
| `email` | `VARCHAR(254)` | UNIQUE, INDEX, NOT NULL | Login identifier |
| `username` | `VARCHAR(80)` | UNIQUE, INDEX, NOT NULL | Login identifier |
| `password` | `VARCHAR(128)` | NOT NULL | Django PBKDF2 hash |
| `is_active` | `BOOLEAN` | DEFAULT TRUE | Account active flag |
| `is_staff` | `BOOLEAN` | DEFAULT FALSE | Admin flag |
| `created_at` | `DATETIME` | NOT NULL | Creation timestamp |
| `updated_at` | `DATETIME` | NOT NULL | Last update timestamp |

### 2. `cg_analyses` (`reports.Analysis`)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `CHAR(32)` / UUID | PK | Unique Analysis ID |
| `user_id` | `BIGINT` | FK -> `cg_users.id` (CASCADE), INDEX | Owner |
| `filename` | `VARCHAR(255)` | NOT NULL | Sanitized filename |
| `language` | `VARCHAR(32)` | INDEX, NOT NULL | Python, JavaScript, Java, C, C++ |
| `file_extension` | `VARCHAR(16)` | NOT NULL | e.g. `.py`, `.js` |
| `source_type` | `VARCHAR(16)` | NOT NULL | `upload` or `paste` |
| `file_size_bytes` | `INT UNSIGNED` | NOT NULL | Input byte count |
| `total_issues` | `INT UNSIGNED` | DEFAULT 0 | Total normalized findings |
| `critical_count` | `INT UNSIGNED` | DEFAULT 0 | Critical findings |
| `high_count` | `INT UNSIGNED` | DEFAULT 0 | High findings |
| `medium_count` | `INT UNSIGNED` | DEFAULT 0 | Medium findings |
| `low_count` | `INT UNSIGNED` | DEFAULT 0 | Low findings |
| `analyzers_used` | `JSON` | NOT NULL | List of completed tool names |
| `coverage_note` | `VARCHAR(500)` | DEFAULT `''` | Analyzer coverage disclosure |
| `status` | `VARCHAR(32)` | INDEX | `completed`, `partial`, `failed` |
| `created_at` | `DATETIME` | INDEX | Submission time |
| `completed_at` | `DATETIME` | NULL | Completion time |

Indexes: `idx_analysis_user_created (user_id, created_at DESC)`, `idx_analysis_user_lang (user_id, language)`.

### 3. `cg_findings` (`reports.Finding`)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `BIGINT` | PK, Auto-increment | Finding ID |
| `analysis_id` | `CHAR(32)` / UUID | FK -> `cg_analyses.id` (CASCADE), INDEX | Parent report |
| `analyzer_name` | `VARCHAR(64)` | INDEX | Pylint, Bandit, ESLint, Semgrep |
| `rule_id` | `VARCHAR(160)` | NOT NULL | Tool rule identifier |
| `severity` | `VARCHAR(16)` | INDEX | CRITICAL, HIGH, MEDIUM, LOW |
| `category` | `VARCHAR(64)` | INDEX | Security, Bug Risk, Code Quality |
| `title` | `VARCHAR(255)` | NOT NULL | Issue title |
| `line_number` | `INT UNSIGNED` | NULL | Source line |
| `column_number` | `INT UNSIGNED` | NULL | Source column |
| `message` | `LONGTEXT` | NOT NULL | Original tool message |
| `suggested_fix` | `LONGTEXT` | NOT NULL | Remediation text |
| `recommendation_source` | `VARCHAR(32)` | DEFAULT `'general_guidance'` | `analyzer` or `general_guidance` |
| `code_snippet` | `LONGTEXT` | DEFAULT `''` | Context lines around issue |
| `ai_explanation` | `JSON` | NULL | Separate optional AI JSON |
| `created_at` | `DATETIME` | NOT NULL | Creation timestamp |

Indexes: `idx_finding_analysis_sev (analysis_id, severity)`, `idx_finding_analysis_cat (analysis_id, category)`.

### 4. `cg_analyzer_executions` (`reports.AnalyzerExecution`)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `BIGINT` | PK, Auto-increment | Execution ID |
| `analysis_id` | `CHAR(32)` / UUID | FK -> `cg_analyses.id` (CASCADE), INDEX | Parent report |
| `analyzer_name` | `VARCHAR(64)` | NOT NULL | Tool name |
| `execution_status` | `VARCHAR(32)` | NOT NULL | `completed`, `failed`, `timeout`, `unavailable` |
| `execution_duration_ms` | `INT UNSIGNED` | DEFAULT 0 | Elapsed milliseconds |
| `findings_count` | `INT UNSIGNED` | DEFAULT 0 | Raw findings count |
| `error_details` | `LONGTEXT` | DEFAULT `''` | Failure/timeout reason |
| `completed_at` | `DATETIME` | NOT NULL | Completion timestamp |
