"""Shared Semgrep runner helper for Semgrep-backed language analyzers (Java, C, C++)."""

from pathlib import Path
from django.conf import settings

from .base import BaseAnalyzer, NormalizedFinding, ToolExecutionRecord
from .parsers import ParserError, parse_semgrep_output
from .worker_runner import resolve_python_tool_executable, run_isolated_command


class SemgrepRuleAnalyzer(BaseAnalyzer):
    """Base analyzer for languages powered by a curated offline Semgrep ruleset."""

    tools = ("Semgrep",)
    ruleset_filename: str = ""

    def analyze(
        self, file_path: Path, source_lines: list[str]
    ) -> tuple[list[NormalizedFinding], list[ToolExecutionRecord]]:
        work_dir = file_path.parent
        config_dir = Path(settings.ANALYZER_CONFIG_DIR)
        semgrep_exec = resolve_python_tool_executable("semgrep")
        semgrep_rules = config_dir / "semgrep_rules" / self.ruleset_filename

        if not semgrep_exec or not semgrep_rules.exists():
            return [], [
                ToolExecutionRecord(
                    tool="Semgrep",
                    status="unavailable",
                    duration_ms=0,
                    error_message=f"Semgrep executable or {self.language} ruleset not found.",
                )
            ]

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
            return [], [
                ToolExecutionRecord("Semgrep", "unavailable", res.duration_ms, 0, res.error_message)
            ]
        if res.timed_out:
            return [], [
                ToolExecutionRecord("Semgrep", "timeout", res.duration_ms, 0, res.error_message)
            ]
        if res.returncode not in (0, 1):
            err_detail = res.stderr.strip() or f"Semgrep exited with code {res.returncode}."
            return [], [
                ToolExecutionRecord("Semgrep", "failed", res.duration_ms, 0, err_detail[:500])
            ]

        try:
            parsed = parse_semgrep_output(res.stdout, source_lines)
            return parsed, [
                ToolExecutionRecord("Semgrep", "completed", res.duration_ms, len(parsed))
            ]
        except ParserError as exc:
            err_detail = res.stderr.strip() or str(exc)
            return [], [
                ToolExecutionRecord("Semgrep", "failed", res.duration_ms, 0, err_detail[:500])
            ]
