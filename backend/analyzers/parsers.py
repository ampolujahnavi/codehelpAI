"""Dedicated output parsers for Pylint, Bandit, ESLint, and Semgrep."""

import json
from .base import (
    NormalizedFinding,
    build_general_recommendation,
    extract_code_snippet,
)


class ParserError(ValueError):
    """Raised when an analyzer outputs unparseable output."""


def _humanize_rule(rule: str) -> str:
    if not rule:
        return "Static Analysis Finding"
    cleaned = rule.split(".")[-1].replace("-", " ").replace("_", " ").strip()
    return cleaned.title() if cleaned else "Static Analysis Finding"


def parse_pylint_output(stdout_text: str, source_lines: list[str]) -> list[NormalizedFinding]:
    """Parse Pylint json2 (or json) stdout into NormalizedFinding objects."""
    text = stdout_text.strip()
    if not text:
        return []
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ParserError(f"Invalid Pylint JSON output: {exc}") from exc

    if isinstance(payload, dict):
        messages = payload.get("messages", [])
    elif isinstance(payload, list):
        messages = payload
    else:
        raise ParserError("Unexpected Pylint JSON structure.")

    findings: list[NormalizedFinding] = []
    for msg in messages:
        msg_type = str(msg.get("type", "warning")).lower()
        symbol = str(msg.get("symbol") or msg.get("message-id") or "pylint-issue")
        msg_id = str(msg.get("message-id") or "")
        rule_id = f"{msg_id}:{symbol}" if msg_id and symbol != msg_id else (msg_id or symbol)
        line_no = msg.get("line")
        col_no = msg.get("column")
        raw_message = str(msg.get("message") or "").strip()

        if msg_type == "fatal":
            severity = "CRITICAL"
            category = "Bug Risk"
        elif msg_type == "error":
            severity = "HIGH"
            category = "Bug Risk"
        elif msg_type == "warning":
            severity = "MEDIUM"
            category = "Code Quality"
        else:
            severity = "LOW"
            category = "Code Quality"

        title = _humanize_rule(symbol)
        findings.append(
            NormalizedFinding(
                tool="Pylint",
                severity=severity,
                category=category,
                title=title,
                line_number=int(line_no) if line_no else None,
                column_number=int(col_no) if col_no is not None else None,
                message=raw_message,
                suggested_fix=build_general_recommendation(category, rule_id, title),
                recommendation_source="general_guidance",
                rule_id=rule_id,
                code_snippet=extract_code_snippet(source_lines, int(line_no) if line_no else None),
            )
        )
    return findings


def parse_bandit_output(stdout_text: str, source_lines: list[str]) -> list[NormalizedFinding]:
    """Parse Bandit JSON stdout into NormalizedFinding objects."""
    text = stdout_text.strip()
    if not text:
        return []
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ParserError(f"Invalid Bandit JSON output: {exc}") from exc

    results = payload.get("results", [])
    critical_tests = {"B102", "B301", "B307", "B602", "B605", "B608"}

    findings: list[NormalizedFinding] = []
    for item in results:
        test_id = str(item.get("test_id") or "BANDIT")
        test_name = str(item.get("test_name") or test_id)
        raw_sev = str(item.get("issue_severity") or "MEDIUM").upper()
        confidence = str(item.get("issue_confidence") or "MEDIUM").upper()
        line_no = item.get("line_number")
        col_no = item.get("col_offset")
        raw_message = str(item.get("issue_text") or "").strip()
        cwe_info = item.get("issue_cwe") or {}
        cwe_id = cwe_info.get("id")
        more_info = str(item.get("more_info") or "").strip()

        if raw_sev == "HIGH" and confidence == "HIGH" and test_id in critical_tests:
            severity = "CRITICAL"
        elif raw_sev in {"HIGH", "MEDIUM", "LOW"}:
            severity = raw_sev
        else:
            severity = "MEDIUM"

        category = "Security"
        title = _humanize_rule(test_name)
        if cwe_id:
            title = f"{title} (CWE-{cwe_id})"

        msg_with_meta = f"{raw_message} [Confidence: {confidence}]"
        if more_info:
            suggested_fix = (
                f"General recommendation (not tool-generated): Remediate {test_id}. "
                f"Reference: {more_info}"
            )
        else:
            suggested_fix = build_general_recommendation(category, test_id, title)

        findings.append(
            NormalizedFinding(
                tool="Bandit",
                severity=severity,
                category=category,
                title=title,
                line_number=int(line_no) if line_no else None,
                column_number=int(col_no) if col_no is not None else None,
                message=msg_with_meta,
                suggested_fix=suggested_fix,
                recommendation_source="general_guidance",
                rule_id=test_id,
                code_snippet=extract_code_snippet(source_lines, int(line_no) if line_no else None),
            )
        )
    return findings


def parse_eslint_output(stdout_text: str, source_lines: list[str]) -> list[NormalizedFinding]:
    """Parse ESLint JSON stdout into NormalizedFinding objects."""
    text = stdout_text.strip()
    if not text:
        return []
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ParserError(f"Invalid ESLint JSON output: {exc}") from exc

    if not isinstance(payload, list):
        raise ParserError("Unexpected ESLint JSON structure.")

    security_rules = {"no-eval", "no-implied-eval", "no-new-func", "no-script-url"}
    critical_js_rules = {"no-eval", "no-implied-eval", "no-new-func"}

    findings: list[NormalizedFinding] = []
    for file_entry in payload:
        for msg in file_entry.get("messages", []):
            rule_id = str(msg.get("ruleId") or ("parsing-error" if msg.get("fatal") else "eslint-issue"))
            eslint_sev = int(msg.get("severity") or 1)
            line_no = msg.get("line")
            col_no = msg.get("column")
            raw_message = str(msg.get("message") or "").strip()

            if rule_id in security_rules:
                category = "Security"
                severity = "CRITICAL" if rule_id in critical_js_rules else "HIGH"
            elif msg.get("fatal") or rule_id == "parsing-error":
                category = "Bug Risk"
                severity = "HIGH"
            elif eslint_sev >= 2:
                category = "Bug Risk"
                severity = "HIGH"
            elif rule_id in {"eqeqeq", "no-unused-vars"}:
                category = "Code Quality"
                severity = "MEDIUM"
            else:
                category = "Code Quality"
                severity = "LOW"

            title = _humanize_rule(rule_id)
            findings.append(
                NormalizedFinding(
                    tool="ESLint",
                    severity=severity,
                    category=category,
                    title=title,
                    line_number=int(line_no) if line_no else None,
                    column_number=int(col_no) if col_no is not None else None,
                    message=raw_message,
                    suggested_fix=build_general_recommendation(category, rule_id, title),
                    recommendation_source="general_guidance",
                    rule_id=rule_id,
                    code_snippet=extract_code_snippet(source_lines, int(line_no) if line_no else None),
                )
            )
    return findings


def parse_semgrep_output(stdout_text: str, source_lines: list[str]) -> list[NormalizedFinding]:
    """Parse Semgrep JSON stdout into NormalizedFinding objects."""
    text = stdout_text.strip()
    if not text:
        return []
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ParserError(f"Invalid Semgrep JSON output: {exc}") from exc

    results = payload.get("results", [])
    critical_cwes = ("CWE-78", "CWE-89", "CWE-95", "CWE-120", "CWE-134", "CWE-502")

    findings: list[NormalizedFinding] = []
    for item in results:
        check_id = str(item.get("check_id") or "semgrep-rule")
        start = item.get("start") or {}
        line_no = start.get("line")
        col_no = start.get("col")
        extra = item.get("extra") or {}
        raw_sev = str(extra.get("severity") or "WARNING").upper()
        raw_message = str(extra.get("message") or "").strip()
        metadata = extra.get("metadata") or {}
        meta_cat = str(metadata.get("category") or "").lower()
        cwe = str(metadata.get("cwe") or "")
        meta_fix = str(metadata.get("fix") or extra.get("fix") or "").strip()

        if meta_cat == "security" or cwe:
            category = "Security"
        elif meta_cat in {"correctness", "bug"}:
            category = "Bug Risk"
        else:
            category = "Code Quality"

        if raw_sev == "CRITICAL":
            severity = "CRITICAL"
        elif raw_sev == "ERROR":
            if any(code in cwe for code in critical_cwes):
                severity = "CRITICAL"
            else:
                severity = "HIGH"
        elif raw_sev == "WARNING":
            severity = "MEDIUM"
        else:
            severity = "LOW"

        title = _humanize_rule(check_id)
        if cwe:
            short_cwe = cwe.split(":")[0].strip()
            if short_cwe and short_cwe not in title:
                title = f"{title} ({short_cwe})"

        if meta_fix:
            suggested_fix = meta_fix
            rec_source = "analyzer"
        else:
            suggested_fix = build_general_recommendation(category, check_id, title)
            rec_source = "general_guidance"

        findings.append(
            NormalizedFinding(
                tool="Semgrep",
                severity=severity,
                category=category,
                title=title,
                line_number=int(line_no) if line_no else None,
                column_number=int(col_no) if col_no is not None else None,
                message=raw_message,
                suggested_fix=suggested_fix,
                recommendation_source=rec_source,
                rule_id=check_id,
                code_snippet=extract_code_snippet(source_lines, int(line_no) if line_no else None),
            )
        )
    return findings
