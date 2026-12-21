"""Analyzer router orchestrating static analysis across supported languages."""

from .base import (
    SEVERITY_RANK,
    BaseAnalyzer,
    NormalizedFinding,
    ToolExecutionRecord,
    deduplicate_findings,
)
from .c_analyzer import CAnalyzer
from .cpp_analyzer import CppAnalyzer
from .java_analyzer import JavaAnalyzer
from .javascript_analyzer import JavaScriptAnalyzer
from .language_detector import SUPPORTED_LANGUAGES
from .python_analyzer import PythonAnalyzer
from .worker_runner import isolated_workspace


ANALYZER_REGISTRY: dict[str, BaseAnalyzer] = {
    "Python": PythonAnalyzer(),
    "JavaScript": JavaScriptAnalyzer(),
    "Java": JavaAnalyzer(),
    "C": CAnalyzer(),
    "C++": CppAnalyzer(),
}


class AnalyzerRouter:
    """Routes validated source code to the language's configured static analyzers."""

    @staticmethod
    def get_analyzer(language: str) -> BaseAnalyzer:
        analyzer = ANALYZER_REGISTRY.get(language)
        if not analyzer:
            raise ValueError(f"No static analyzer registered for language '{language}'.")
        return analyzer

    def run_analysis(
        self,
        *,
        analysis_id: str,
        filename: str,
        language: str,
        extension: str,
        code: str,
    ) -> dict:
        """
        Execute static analysis inside an isolated workspace and return a normalized report dict.
        Never executes uploaded source code.
        """
        analyzer = self.get_analyzer(language)
        source_lines = code.splitlines()

        with isolated_workspace(filename, code) as (_work_dir, target_file):
            raw_findings, executions = analyzer.analyze(target_file, source_lines)

        findings = deduplicate_findings(raw_findings)
        findings.sort(
            key=lambda f: (
                SEVERITY_RANK.get(f.severity, 99),
                f.line_number or 999999,
                f.tool,
            )
        )

        severity_summary = {
            "critical": sum(1 for f in findings if f.severity == "CRITICAL"),
            "high": sum(1 for f in findings if f.severity == "HIGH"),
            "medium": sum(1 for f in findings if f.severity == "MEDIUM"),
            "low": sum(1 for f in findings if f.severity == "LOW"),
        }

        completed_tools = [e for e in executions if e.status == "completed"]
        failed_tools = [e for e in executions if e.status != "completed"]

        if not executions or len(completed_tools) == 0:
            status = "failed"
        elif failed_tools:
            status = "partial"
        else:
            status = "completed"

        lang_meta = SUPPORTED_LANGUAGES.get(language, {})
        return {
            "analysis_id": analysis_id,
            "filename": filename,
            "language": language,
            "extension": extension,
            "status": status,
            "analyzers_used": [e.tool for e in completed_tools],
            "coverage_note": lang_meta.get("coverage_note", ""),
            "total_issues": len(findings),
            "severity_summary": severity_summary,
            "findings": [f.to_dict() for f in findings],
            "tool_executions": [e.to_dict() for e in executions],
        }
