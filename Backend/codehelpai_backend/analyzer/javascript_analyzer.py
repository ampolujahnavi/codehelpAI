import json
import subprocess
import tempfile
from pathlib import Path


ANALYZER_DIR = Path(__file__).resolve().parent
ESLINT_DIR = ANALYZER_DIR / "javascript_tools"
ESLINT_EXECUTABLE = ESLINT_DIR / "node_modules" / ".bin" / "eslint.cmd"


def analyze_javascript_code(code):
    if not isinstance(code, str) or not code.strip():
        raise ValueError("JavaScript code cannot be empty.")

    if len(code) > 50000:
        raise ValueError("Code exceeds the maximum allowed size.")

    temp_file = None

    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".js",
            encoding="utf-8",
            newline="\n",
            delete=False,
            dir=ESLINT_DIR
        ) as file:
            file.write(code)
            temp_file = Path(file.name)

        result = subprocess.run(
            [
                str(ESLINT_EXECUTABLE),
                "--format",
                "json",
                str(temp_file)
            ],
            cwd=ESLINT_DIR,
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=30
        )

        if result.returncode not in (0, 1):
            raise RuntimeError("ESLint could not analyze the submitted code.")

        reports = json.loads(result.stdout)
        issues = []

        for report in reports:
            for message in report.get("messages", []):
                severity = "HIGH" if message["severity"] == 2 else "MEDIUM"

                issues.append({
                    "tool": "eslint",
                    "category": "quality",
                    "severity": severity,
                    "line": message.get("line"),
                    "column": message.get("column"),
                    "code": message.get("ruleId") or "syntax-error",
                    "message": message.get("message"),
                    "suggestion": "Review this JavaScript issue and correct the code."
                })

        return {
            "language": "JavaScript",
            "summary": {
                "total_issues": len(issues),
                "security_issues": 0,
                "quality_issues": len(issues)
            },
            "issues": issues
        }

    finally:
        if temp_file and temp_file.exists():
            temp_file.unlink()