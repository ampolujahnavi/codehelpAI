
import subprocess
import sys


def analyze_python_code(code):
    results = []

    with open("temp_analysis.py", "w", encoding="utf-8") as file:
        file.write(code)

    tools = [
        ["pylint", "--output-format=json", "temp_analysis.py"],
        ["bandit", "-f", "json", "temp_analysis.py"]
    ]

    for command in tools:
        try:
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=30
            )

            results.append({
                "tool": command[0],
                "output": result.stdout,
                "error": result.stderr
            })

        except Exception as error:
            results.append({
                "tool": command[0],
                "error": str(error)
            })

    return results
