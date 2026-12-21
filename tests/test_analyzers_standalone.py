"""Standalone test script verifying all 5 language analyzers and validation logic."""

from pathlib import Path
import sys

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from django.conf import settings

if not settings.configured:
    settings.configure(
        ANALYZER_WORKER_DIR=PROJECT_ROOT / "analyzer_worker",
        ANALYZER_CONFIG_DIR=PROJECT_ROOT / "analyzer_worker" / "configs",
        ANALYZER_TIMEOUT_SECONDS=45,
        MAX_UPLOAD_SIZE_BYTES=512 * 1024,
        ANALYZER_EXECUTION_MODE="local_isolated",
    )

from analyzers import AnalyzerRouter, validate_submission
from analyzers.language_detector import SubmissionValidationError


def test_validation_cases():
    # Empty file rejected
    try:
        validate_submission(raw_bytes=b"", filename="empty.py", max_size_bytes=1024)
        raise AssertionError("Empty file should fail validation")
    except SubmissionValidationError:
        pass

    # Unsupported extension rejected
    try:
        validate_submission(raw_bytes=b"puts 'hi'", filename="script.rb", max_size_bytes=1024)
        raise AssertionError("Unsupported extension should fail validation")
    except SubmissionValidationError:
        pass

    # Oversized file rejected
    try:
        validate_submission(raw_bytes=b"x = 1\n" * 500, filename="big.py", max_size_bytes=100)
        raise AssertionError("Oversized file should fail validation")
    except SubmissionValidationError:
        pass

    # Mismatched language rejected
    try:
        validate_submission(
            raw_bytes=b"print('hi')",
            filename="app.py",
            selected_language="JavaScript",
            max_size_bytes=1024,
        )
        raise AssertionError("Mismatched language should fail validation")
    except SubmissionValidationError:
        pass

    print("[PASS] Validation checks (empty, unsupported, oversized, mismatch)")


def test_all_languages():
    router = AnalyzerRouter()
    samples_dir = Path(__file__).resolve().parent / "samples"

    cases = [
        ("vulnerable.py", "Python", {"Pylint", "Bandit"}, True),
        ("clean.py", "Python", {"Pylint", "Bandit"}, False),
        ("vulnerable.js", "JavaScript", {"ESLint", "Semgrep"}, True),
        ("VulnerableDemo.java", "Java", {"Semgrep"}, True),
        ("vulnerable.c", "C", {"Semgrep"}, True),
        ("vulnerable.cpp", "C++", {"Semgrep"}, True),
    ]

    for fname, lang, expected_tools, expect_findings in cases:
        code = (samples_dir / fname).read_text(encoding="utf-8")
        validated = validate_submission(raw_bytes=code.encode("utf-8"), filename=fname)
        assert validated["language"] == lang
        result = router.run_analysis(
            analysis_id=f"test-{fname}",
            filename=validated["filename"],
            language=validated["language"],
            extension=validated["extension"],
            code=validated["code"],
        )
        used = set(result["analyzers_used"])
        assert result["status"] == "completed", f"{fname} status={result['status']} execs={result['tool_executions']}"
        assert expected_tools.issubset(used), f"{fname} expected {expected_tools}, got {used}"
        if expect_findings:
            assert result["total_issues"] > 0, f"{fname} expected >0 findings"
        else:
            assert result["total_issues"] == 0, f"{fname} expected 0 findings, got {result['findings']}"

        print(
            f"[PASS] {lang:10s} | {fname:20s} | tools={sorted(used)} | issues={result['total_issues']} | summary={result['severity_summary']}"
        )


if __name__ == "__main__":
    test_validation_cases()
    test_all_languages()
    print("ALL STANDALONE ANALYZER TESTS PASSED!")
