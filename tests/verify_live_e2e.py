"""Live end-to-end verification against running Vite frontend + Django/MySQL backend."""

import time
import requests

FRONTEND_URL = "http://localhost:5173"
BACKEND_URL = "http://127.0.0.1:8000"


def main():
    ts = int(time.time())

    # 1. Frontend & Backend health
    r_fe = requests.get(f"{FRONTEND_URL}/", timeout=10)
    assert r_fe.status_code == 200 and "CodeGuard AI" in r_fe.text, f"Frontend check failed: {r_fe.status_code}"

    r_be = requests.get(f"{BACKEND_URL}/api/health/", timeout=10)
    assert r_be.status_code == 200 and r_be.json()["database_connected"] is True, r_be.text

    # 2. Vite proxy -> Django -> MySQL
    r_px = requests.get(f"{FRONTEND_URL}/api/health/", timeout=10)
    assert r_px.status_code == 200 and r_px.json()["database_connected"] is True, r_px.text
    print("Health & Proxy OK:", r_px.json())

    # 3. Registration & Login
    username = f"verify_{ts}"
    email = f"verify_{ts}@example.com"
    password = "VerifyPass!123"

    reg = requests.post(
        f"{FRONTEND_URL}/api/auth/register/",
        json={
            "full_name": "Live Verify User",
            "email": email,
            "username": username,
            "password": password,
            "confirm_password": password,
        },
        timeout=10,
    )
    assert reg.status_code == 201, f"Register failed: {reg.status_code} {reg.text}"

    login = requests.post(
        f"{FRONTEND_URL}/api/auth/login/",
        json={"identifier": username, "password": password},
        timeout=10,
    )
    assert login.status_code == 200, f"Login failed: {login.status_code} {login.text}"
    token = login.json()["tokens"]["access"]
    hdr = {"Authorization": f"Bearer {token}"}

    # 4. Submit Code Analysis (Python)
    py_code = 'import subprocess\nsubprocess.call("id", shell=True)\neval("1+1")\n'
    ana = requests.post(
        f"{FRONTEND_URL}/api/analysis/submit/",
        headers=hdr,
        json={"language": "Python", "filename": "live_check.py", "code": py_code},
        timeout=45,
    )
    assert ana.status_code == 201, f"Analysis submit failed: {ana.status_code} {ana.text}"
    ana_data = ana.json()
    aid = ana_data["analysis_id"]
    assert ana_data["status"] == "completed"
    assert ana_data["total_issues"] > 0

    # 5. Report Retrieval
    rep = requests.get(f"{FRONTEND_URL}/api/reports/{aid}/", headers=hdr, timeout=10)
    assert rep.status_code == 200 and rep.json()["analysis_id"] == aid, rep.text

    # 6. History Retrieval
    hist = requests.get(f"{FRONTEND_URL}/api/reports/", headers=hdr, timeout=10)
    assert hist.status_code == 200 and hist.json()["count"] >= 1, hist.text

    # 7. Dashboard Summary
    dash = requests.get(f"{FRONTEND_URL}/api/dashboard/summary/", headers=hdr, timeout=10)
    assert dash.status_code == 200 and dash.json()["total_analyses"] >= 1, dash.text

    print(
        f"Live E2E OK: user={username}, analysis_id={aid}, "
        f"tools={ana_data['analyzers_used']}, total_issues={ana_data['total_issues']}, "
        f"history_count={hist.json()['count']}, dashboard_analyses={dash.json()['total_analyses']}"
    )


if __name__ == "__main__":
    main()
