"""Base abstractions, common normalized schema, and deduplication helpers."""

from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass
from pathlib import Path


SEVERITY_LEVELS = ("CRITICAL", "HIGH", "MEDIUM", "LOW")
SEVERITY_RANK = {level: idx for idx, level in enumerate(SEVERITY_LEVELS)}


@dataclass
class NormalizedFinding:
    tool: str
    severity: str
    category: str
    title: str
    line_number: int | None
    column_number: int | None
    message: str
    suggested_fix: str
    recommendation_source: str  # "analyzer" or "general_guidance"
    rule_id: str
    code_snippet: str = ""

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class ToolExecutionRecord:
    tool: str
    status: str  # completed | failed | timeout | unavailable
    duration_ms: int
    findings_count: int = 0
    error_message: str = ""

    def to_dict(self) -> dict:
        return asdict(self)


def extract_code_snippet(source_lines: list[str], line_number: int | None, context: int = 1) -> str:
    """Safely extract up to a few lines around line_number without executing anything."""
    if not line_number or line_number < 1 or line_number > len(source_lines):
        return ""
    start = max(1, line_number - context)
    end = min(len(source_lines), line_number + context)
    snippet_lines = []
    for idx in range(start, end + 1):
        raw_line = source_lines[idx - 1][:240]
        snippet_lines.append(f"{idx}: {raw_line}")
    return "\n".join(snippet_lines)


def build_general_recommendation(category: str, rule_id: str, title: str) -> str:
    """
    Generate clearly labelled general remediation guidance ONLY when the analyzer
    itself did not return a fix string.
    """
    rule_lower = f"{rule_id} {title}".lower()
    if "unused" in rule_lower:
        return "General recommendation (not tool-generated): Remove unused imports, variables, or dead code to improve clarity."
    if "line-too-long" in rule_lower:
        return "General recommendation (not tool-generated): Wrap long lines to stay within standard readability limits (80-100 chars)."
    if "docstring" in rule_lower:
        return "General recommendation (not tool-generated): Add a concise docstring describing purpose, inputs, and return values."
    if "naming" in rule_lower or "invalid-name" in rule_lower:
        return "General recommendation (not tool-generated): Follow language naming conventions (e.g., snake_case in Python, camelCase in JS/Java)."
    if "eval" in rule_lower or "exec" in rule_lower or "subprocess" in rule_lower:
        return "General recommendation (not tool-generated): Avoid dynamic code or shell execution; use safe APIs and strict allowlist validation."
    if "password" in rule_lower or "secret" in rule_lower or "hardcoded" in rule_lower:
        return "General recommendation (not tool-generated): Move credentials and secrets to environment variables or a secure secret manager."
    if "sql" in rule_lower:
        return "General recommendation (not tool-generated): Use parameterized queries or prepared statements instead of string concatenation."
    if category == "Security":
        return "General recommendation (not tool-generated): Validate and sanitize untrusted inputs and apply the principle of least privilege."
    return "General recommendation (not tool-generated): Review the flagged line and refactor according to language best practices."


def deduplicate_findings(findings: list[NormalizedFinding]) -> list[NormalizedFinding]:
    """Remove exact duplicate findings while preserving distinct analyzer reports."""
    seen: set[tuple] = set()
    unique: list[NormalizedFinding] = []
    for item in findings:
        key = (
            item.tool.lower(),
            item.rule_id.lower(),
            item.line_number or 0,
            item.message.strip(),
        )
        if key not in seen:
            seen.add(key)
            unique.append(item)
    return unique


class BaseAnalyzer(ABC):
    """Abstract base class for language-specific static analyzers."""

    language: str = ""
    tools: tuple[str, ...] = ()

    @abstractmethod
    def analyze(self, file_path: Path, source_lines: list[str]) -> tuple[list[NormalizedFinding], list[ToolExecutionRecord]]:
        """Run static analysis on file_path inside an isolated workspace."""
