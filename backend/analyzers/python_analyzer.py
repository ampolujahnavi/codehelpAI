"""Python static analyzer integrating Pylint and Bandit."""

from pathlib import Path
from django.conf import settings

from .base import BaseAnalyzer, NormalizedFinding, ToolExecutionRecord
from .parsers import ParserError, parse_bandit_output, parse_pylint_output
from .worker_runner import resolve_python_tool_executable, run_isolated_command


class PythonAnalyzer(BaseAnalyzer):
    """Runs Pylint (code quality/bugs) and Bandit (security) on Python files."""

    language = "Python"
    tools = ("Pylint", "Bandit")

    def analyze(
        self, file_path: Path, source_lines: list[str]
    ) -> tuple[list[NormalizedFinding], list[ToolExecutionRecord]]:
        findings: list[NormalizedFinding] = []
        executions: list[ToolExecutionRecord] = []
        work_dir = file_path.parent
        config_dir = Path(settings.ANALYZER_CONFIG_DIR)

        # 1. Pylint
        pylint_exec = resolve_python_tool_executable("pylint")
        if not pylint_exec:
            executions.append(
                ToolExecutionRecord(
                    tool="Pylint",
                    status="unavailable",
                    duration_ms=0,
                    error_message="Pylint executable not found in worker environment.",
                )
            )
        else:
            pylint_rc = config_dir / "pylintrc"
            cmd = [
                pylint_exec,
                "--output-format=json2",
                "--score=no",
                "--persistent=no",
            ]
            if pylint_rc.exists():
                cmd.append(f"--rcfile={pylint_rc}")
            cmd.append(file_path.name)

            res = run_isolated_command(cmd, work_dir)
            if res.unavailable:
                executions.append(
                    ToolExecutionRecord("Pylint", "unavailable", res.duration_ms, 0, res.error_message)
                )
            elif res.timed_out:
                executions.append(
                    ToolExecutionRecord("Pylint", "timeout", res.duration_ms, 0, res.error_message)
                )
            else:
                try:
                    parsed = parse_pylint_output(res.stdout, source_lines)
                    findings.extend(parsed)
                    executions.append(
                        ToolExecutionRecord("Pylint", "completed", res.duration_ms, len(parsed))
                    )
                except ParserError as exc:
                    err_detail = res.stderr.strip() or str(exc)
                    executions.append(
                        ToolExecutionRecord("Pylint", "failed", res.duration_ms, 0, err_detail[:500])
                    )

        # 2. Bandit
        bandit_exec = resolve_python_tool_executable("bandit")
        if not bandit_exec:
            executions.append(
                ToolExecutionRecord(
                    tool="Bandit",
                    status="unavailable",
                    duration_ms=0,
                    error_message="Bandit executable not found in worker environment.",
                )
            )
        else:
            bandit_cfg = config_dir / "bandit.yaml"
            cmd = [bandit_exec, "-f", "json", "-q"]
            if bandit_cfg.exists():
                cmd.extend(["-c", str(bandit_cfg)])
            cmd.append(file_path.name)

            res = run_isolated_command(cmd, work_dir)
            if res.unavailable:
                executions.append(
                    ToolExecutionRecord("Bandit", "unavailable", res.duration_ms, 0, res.error_message)
                )
            elif res.timed_out:
                executions.append(
                    ToolExecutionRecord("Bandit", "timeout", res.duration_ms, 0, res.error_message)
                )
            elif res.returncode not in (0, 1):
                err_detail = res.stderr.strip() or f"Bandit exited with code {res.returncode}."
                executions.append(
                    ToolExecutionRecord("Bandit", "failed", res.duration_ms, 0, err_detail[:500])
                )
            else:
                try:
                    parsed = parse_bandit_output(res.stdout, source_lines)
                    findings.extend(parsed)
                    executions.append(
                        ToolExecutionRecord("Bandit", "completed", res.duration_ms, len(parsed))
                    )
                except ParserError as exc:
                    err_detail = res.stderr.strip() or str(exc)
                    executions.append(
                        ToolExecutionRecord("Bandit", "failed", res.duration_ms, 0, err_detail[:500])
                    )

        return findings, executions
