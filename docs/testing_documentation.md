# CodeGuard AI — Testing Documentation

## Test Layers

### 1. Standalone Static Analyzer Engine (`tests/test_analyzers_standalone.py`)
Verifies input validation (empty files, unsupported extensions, oversized uploads, language-extension mismatches) and real analyzer execution (`Pylint`, `Bandit`, `ESLint`, `Semgrep`) across all five supported languages (`Python`, `JavaScript`, `Java`, `C`, `C++`) using sample files in `tests/samples/`.

Run:
```powershell
.\backend\.venv\Scripts\python.exe tests\test_analyzers_standalone.py
```

### 2. Backend Django + MySQL Integration Suite (`backend/reports/tests.py`)
Verifies against MySQL:
- User registration, duplicate email/username rejection, login (email & username), profile update, password change, logout token blacklisting.
- File upload & pasted-code analysis across Python, JavaScript, Java, C, and C++.
- Persistence of `Analysis`, `Finding`, and `AnalyzerExecution` records in MySQL.
- Strict user isolation (User B receives HTTP 404 when attempting to view, export, explain, or delete User A's report).
- Report comparison, JSON export, deletion, and real MySQL-driven dashboard statistics.
- Graceful handling when optional AI explanation is unconfigured.

Run:
```powershell
.\backend\.venv\Scripts\python.exe backend\manage.py test
```

### 3. Frontend Component & Build Verification (`frontend/src/__tests__/App.test.jsx`)
Verifies Landing, Registration, and Login rendering via Vitest + React Testing Library, plus Vite production bundling.

Run:
```powershell
cd frontend
npm run test
npm run build
```
