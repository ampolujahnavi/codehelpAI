"""Language detection, file validation, and extension mapping."""

from pathlib import Path
import re


class SubmissionValidationError(ValueError):
    """Raised when uploaded or pasted code fails static validation."""


SUPPORTED_LANGUAGES = {
    "Python": {
        "extensions": [".py"],
        "default_filename": "snippet.py",
        "analyzers": ["Pylint", "Bandit"],
        "coverage_note": "Comprehensive code-quality (Pylint) and security (Bandit) checks.",
    },
    "JavaScript": {
        "extensions": [".js", ".jsx"],
        "default_filename": "snippet.js",
        "analyzers": ["ESLint", "Semgrep"],
        "coverage_note": "Coding-standard/AST quality checks (ESLint) and security/pattern rules (Semgrep).",
    },
    "Java": {
        "extensions": [".java"],
        "default_filename": "Snippet.java",
        "analyzers": ["Semgrep"],
        "coverage_note": "Security and bug-pattern rules via Semgrep (does not invoke javac).",
    },
    "C": {
        "extensions": [".c"],
        "default_filename": "snippet.c",
        "analyzers": ["Semgrep"],
        "coverage_note": "Memory-safety, format-string, and injection pattern rules via Semgrep.",
    },
    "C++": {
        "extensions": [".cpp", ".cc", ".cxx"],
        "default_filename": "snippet.cpp",
        "analyzers": ["Semgrep"],
        "coverage_note": "C/C++ unsafe-API and security pattern rules via Semgrep.",
    },
}

EXTENSION_TO_LANGUAGE = {
    ext: lang
    for lang, meta in SUPPORTED_LANGUAGES.items()
    for ext in meta["extensions"]
}

LANGUAGE_ALIASES = {
    "python": "Python",
    "py": "Python",
    "javascript": "JavaScript",
    "js": "JavaScript",
    "jsx": "JavaScript",
    "java": "Java",
    "c": "C",
    "c++": "C++",
    "cpp": "C++",
}

SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]")


def get_supported_languages_info() -> list[dict]:
    """Return structured metadata for all supported programming languages."""
    return [
        {
            "language": lang,
            "extensions": meta["extensions"],
            "analyzers": meta["analyzers"],
            "coverage_note": meta["coverage_note"],
        }
        for lang, meta in SUPPORTED_LANGUAGES.items()
    ]


def normalize_language_name(language: str | None) -> str | None:
    """Normalize user-supplied language name to canonical label."""
    if not language:
        return None
    cleaned = language.strip().lower()
    return LANGUAGE_ALIASES.get(cleaned)


def sanitize_filename(filename: str | None) -> str:
    """Strip directory traversal components and unsafe characters from a filename."""
    if not filename:
        return ""
    base = Path(filename.replace("\\", "/")).name.strip()
    if not base or base in {".", ".."}:
        return ""
    sanitized = SAFE_FILENAME_RE.sub("_", base)
    return sanitized[:180]


def detect_language_from_extension(filename: str) -> tuple[str | None, str]:
    """Detect canonical programming language and lowercase extension from filename."""
    clean_name = sanitize_filename(filename)
    ext = Path(clean_name).suffix.lower() if clean_name else ""
    return EXTENSION_TO_LANGUAGE.get(ext), ext


def validate_submission(
    *,
    code: str | None = None,
    raw_bytes: bytes | None = None,
    filename: str | None = None,
    selected_language: str | None = None,
    max_size_bytes: int = 512 * 1024,
) -> dict:
    """
    Validate file upload or pasted code without executing anything.
    Returns dict with: language, filename, extension, code, size_bytes, source_type.
    """
    if raw_bytes is not None:
        size_bytes = len(raw_bytes)
        if size_bytes == 0:
            raise SubmissionValidationError("Uploaded file is empty. Please provide non-empty source code.")
        if size_bytes > max_size_bytes:
            raise SubmissionValidationError(
                f"File size ({size_bytes} bytes) exceeds maximum allowed limit ({max_size_bytes} bytes)."
            )
        if b"\x00" in raw_bytes:
            raise SubmissionValidationError("Binary files are not supported. Please upload plain-text source code.")
        try:
            decoded_code = raw_bytes.decode("utf-8")
        except UnicodeDecodeError:
            try:
                decoded_code = raw_bytes.decode("latin-1")
            except UnicodeDecodeError as exc:
                raise SubmissionValidationError("Unable to decode file as text source code.") from exc
        source_type = "upload"
    else:
        if code is None:
            raise SubmissionValidationError("No source code or file was provided.")
        decoded_code = code
        size_bytes = len(decoded_code.encode("utf-8"))
        if size_bytes == 0 or not decoded_code.strip():
            raise SubmissionValidationError("Source code input is empty. Please paste valid code.")
        if size_bytes > max_size_bytes:
            raise SubmissionValidationError(
                f"Code size ({size_bytes} bytes) exceeds maximum allowed limit ({max_size_bytes} bytes)."
            )
        if "\x00" in decoded_code:
            raise SubmissionValidationError("Invalid null bytes detected in source code.")
        source_type = "paste"

    if not decoded_code.strip():
        raise SubmissionValidationError("Source code contains only whitespace.")

    canonical_selected = normalize_language_name(selected_language)
    if selected_language and not canonical_selected:
        raise SubmissionValidationError(
            f"Unsupported programming language '{selected_language}'. "
            f"Supported languages: {', '.join(SUPPORTED_LANGUAGES.keys())}."
        )

    clean_name = sanitize_filename(filename)
    detected_lang, ext = detect_language_from_extension(clean_name) if clean_name else (None, "")

    if source_type == "upload":
        if not clean_name or not ext:
            raise SubmissionValidationError(
                "Uploaded file must include a supported file extension (.py, .js, .jsx, .java, .c, .cpp, .cc, .cxx)."
            )
        if not detected_lang:
            raise SubmissionValidationError(
                f"Unsupported file extension '{ext}'. Supported extensions: "
                f"{', '.join(EXTENSION_TO_LANGUAGE.keys())}."
            )
        if canonical_selected and canonical_selected != detected_lang:
            raise SubmissionValidationError(
                f"Language mismatch: selected '{canonical_selected}' does not match uploaded file extension '{ext}' "
                f"(detected '{detected_lang}')."
            )
        final_language = canonical_selected or detected_lang
        final_filename = clean_name
        final_ext = ext
    else:
        if not canonical_selected and not detected_lang:
            raise SubmissionValidationError(
                "Please select a programming language when pasting source code."
            )
        if canonical_selected and detected_lang and canonical_selected != detected_lang:
            raise SubmissionValidationError(
                f"Language mismatch: selected '{canonical_selected}' does not match filename extension '{ext}'."
            )
        final_language = canonical_selected or detected_lang
        meta = SUPPORTED_LANGUAGES[final_language]
        if clean_name and ext in meta["extensions"]:
            final_filename = clean_name
            final_ext = ext
        else:
            final_filename = meta["default_filename"]
            final_ext = Path(final_filename).suffix.lower()

    return {
        "language": final_language,
        "filename": final_filename,
        "extension": final_ext,
        "code": decoded_code,
        "size_bytes": size_bytes,
        "source_type": source_type,
    }
