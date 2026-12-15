
import json
import subprocess
import tempfile
import os


def analyze_python_code(code):
    issues = []

    # Create a unique temporary Python file
    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".py",
            encoding="utf-8",
            delete=False
        ) as file:
            file.write(code)
            temp_path = file.name

        # Run Pylint and Bandit
        tools = [
            {
                "name": "pylint",
                "command": [
                    "pylint",
                    "--output-format=json",
                    temp_path
                ]
            },
            {
                "name": "bandit",
                "command": [
                    "bandit",
                    "-f",
                    "json",
                    temp_path
                ]
            }
        ]

        for tool in tools:
            try:
                result = subprocess.run(
                    tool["command"],
                    capture_output=True,
                    text=True,
                    timeout=30
                )

                if tool["name"] == "pylint":
                    if result.stdout.strip():
                        pylint_results = json.loads(result.stdout)

                        for item in pylint_results:
                            severity_map = {
                                "fatal": "HIGH",
                                "error": "HIGH",
                                "warning": "MEDIUM",
                                "convention": "LOW",
                                "refactor": "LOW"
                            }

                            issues.append({
                                "tool": "pylint",
                                "category": "quality",
                                "severity": severity_map.get(
                                    item.get("type", "").lower(),
                                    "LOW"
                                ),
                                "line": item.get("line"),
                                "column": item.get("column"),
                                "code": item.get("symbol"),
                                "message": item.get("message"),
                                "suggestion": (
                                    "Review this issue and improve the code."
                                )
                            })

                elif tool["name"] == "bandit":
                    if result.stdout.strip():
                        bandit_results = json.loads(result.stdout)

                        for item in bandit_results.get("results", []):
                            issues.append({
                                "tool": "bandit",
                                "category": "security",
                                "severity": item.get(
                                    "issue_severity", "LOW"
                                ).upper(),
                                "line": item.get("line_number"),
                                "column": item.get("col_offset"),
                                "code": item.get("test_id"),
                                "message": item.get("issue_text"),
                                "suggestion": item.get("more_info")
                            })

            except subprocess.TimeoutExpired:
                issues.append({
                    "tool": tool["name"],
                    "category": "tool",
                    "severity": "INFO",
                    "line": None,
                    "column": None,
                    "code": "TIMEOUT",
                    "message": "Analysis tool timed out.",
                    "suggestion": "Try analyzing the code again."
                })

            except (json.JSONDecodeError, OSError) as error:
                issues.append({
                    "tool": tool["name"],
                    "category": "tool",
                    "severity": "INFO",
                    "line": None,
                    "column": None,
                    "code": "ANALYSIS_ERROR",
                    "message": str(error),
                    "suggestion": "Check whether the analysis tool is installed."
                })

        security_count = sum(
            1 for issue in issues
            if issue["category"] == "security"
        )

        quality_count = sum(
            1 for issue in issues
            if issue["category"] == "quality"
        )

        return {
            "language": "Python",
            "summary": {
                "total_issues": len(issues),
                "security_issues": security_count,
                "quality_issues": quality_count
            },
            "issues": issues
        }

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
