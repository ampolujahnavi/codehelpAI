"""JavaScript/JSX static analyzer integrating ESLint and Semgrep."""

from pathlib import Path
from django.conf import settings

from .base import BaseAnalyzer, NormalizedFinding, ToolExecutionRecord
from .parsers import ParserError, parse_eslint_output, parse_semgrep_output
from .worker_runner import (
    resolve_eslint_executable,
    resolve_python_tool_executable,
    run_isolated_command,
)


class JavaScriptAnalyzer(BaseAnalyzer):
    """Runs ESLint (code quality/standards) and Semgrep (security patterns) on JS/JSX files."""

    language = "JavaScript"
    tools = ("ESLint", "Semgrep")

    def analyze(
        self, file_path: Path, source_lines: list[str]
    ) -> tuple[list[NormalizedFinding], list[ToolExecutionRecord]]:
        findings: list[NormalizedFinding] = []
        executions: list[ToolExecutionRecord] = []
        work_dir = file_path.parent
        config_dir = Path(settings.ANALYZER_CONFIG_DIR)

        # 1. ESLint
        eslint_exec = resolve_eslint_executable()
        eslint_cfg = config_dir / "eslint.config.mjs"
        if not eslint_exec or not eslint_cfg.exists():
            executions.append(
                ToolExecutionRecord(
                    tool="ESLint",
                    status="unavailable",
                    duration_ms=0,
                    error_message="ESLint binary or pinned configuration not found.",
                )
            )
        else:
            cmd = [
                eslint_exec,
                "--no-config-lookup",
                "--config",
                str(eslint_cfg),
                "--format",
                "json",
                file_path.name,
            ]
            res = run_isolated_command(cmd, work_dir)
            if res.unavailable:
                executions.append(
                    ToolExecutionRecord("ESLint", "unavailable", res.duration_ms, 0, res.error_message)
                )
            elif res.timed_out:
                executions.append(
                    ToolExecutionRecord("ESLint", "timeout", res.duration_ms, 0, res.error_message)
                )
            else:
                try:
                    parsed = parse_eslint_output(res.stdout, source_lines)
                    findings.extend(parsed)
                    executions.append(
                        ToolExecutionRecord("ESLint", "completed", res.duration_ms, len(parsed))
                    )
                except ParserError as exc:
                    err_detail = res.stderr.strip() or str(exc)
                    executions.append(
                        ToolExecutionRecord("ESLint", "failed", res.duration_ms, 0, err_detail[:500])
                    )

        # 2. Semgrep (offline ruleset)
        semgrep_exec = resolve_python_tool_executable("semgrep")
        semgrep_rules = config_dir / "semgrep_rules" / "javascript.yml"
        if not semgrep_exec or not semgrep_rules.exists():
            executions.append(
                ToolExecutionRecord(
                    tool="Semgrep",
                    status="unavailable",
                    duration_ms=0,
                    error_message="Semgrep executable or JavaScript ruleset not found.",
                )
            )
        else:
            cmd = [
                semgrep_exec,
                "scan",
                "--config",
                str(semgrep_rules),
                "--json",
                "--quiet",
                "--no-git-ignore",
                "--metrics=off",
                file_path.name,
            ]
            res = run_isolated_command(cmd, work_dir)
            if res.unavailable:
                executions.append(
                    ToolExecutionRecord("Semgrep", "unavailable", res.duration_ms, 0, res.error_message)
                )
            elif res.timed_out:
                executions.append(
                    ToolExecutionRecord("Semgrep", "timeout", res.duration_ms, 0, res.error_message)
                )
            elif res.returncode not in (0, 1):
                err_detail = res.stderr.strip() or f"Semgrep exited with code {res.returncode}."
                executions.append(
                    ToolExecutionRecord("Semgrep", "failed", res.duration_ms, 0, err_detail[:500])
                )
            else:
                try:
                    parsed = parse_semgrep_output(res.stdout, source_lines)
                    findings.extend(parsed)
                    executions.append(
                        ToolExecutionRecord("Semgrep", "completed", res.duration_ms, len(parsed))
                    )
                except ParserError as exc:
                    err_detail = res.stderr.strip() or str(exc)
                    executions.append(
                        ToolExecutionRecord("Semgrep", "failed", res.duration_ms, 0, err_detail[:500])
                    )

        return findings, executions
