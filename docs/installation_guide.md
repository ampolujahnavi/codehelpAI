# CodeGuard AI — Installation & Deployment Guide

## Prerequisites
- **Python 3.11+**
- **Node.js 20+** and **npm 10+**
- **MySQL 8.0** (mandatory — sole database)
- **Git**

---

## 1. MySQL 8.0 Database Setup
1. Ensure the MySQL 8.0 server is running (`MySQL80` service on Windows or `mysqld` on Linux).
2. Execute the database creation script:
   ```sql
   mysql -u root -p < database/create_database.sql
   ```
   This creates `codeguard_ai` with `utf8mb4` encoding.

---

## 2. Environment Configuration
1. Copy `.env.example` to `.env` in the project root:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Update `.env` with your MySQL credentials (`DB_NAME=codeguard_ai`, `DB_USER`, `DB_PASSWORD`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`) and a strong `DJANGO_SECRET_KEY`.
3. *(Optional)* To enable AI explanations for individual findings, set `AI_EXPLANATION_ENABLED=True`, `AI_PROVIDER=gemini` (or `openai`), and `AI_API_KEY=<your-key>`.

---

## 3. Backend & Static Analyzers Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\python.exe manage.py makemigrations accounts reports
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

## 4. Isolated ESLint Worker Setup
```powershell
cd analyzer_worker
npm install
```

## 5. React Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 6. Containerized Deployment (Optional Docker Compose)
When Docker Desktop / Docker Engine is available:
```bash
docker compose build
docker compose --profile worker-image build analyzer-worker
docker compose up -d
```
Set `ANALYZER_EXECUTION_MODE=docker` in `.env` to run static analyzers inside the `--network=none --read-only` worker container.
