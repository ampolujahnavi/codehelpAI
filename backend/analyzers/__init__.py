"""Modular static analysis engine for CodeGuard AI."""

from .language_detector import (
    SUPPORTED_LANGUAGES,
    detect_language_from_extension,
    get_supported_languages_info,
    validate_submission,
)
from .router import AnalyzerRouter

__all__ = [
    "SUPPORTED_LANGUAGES",
    "AnalyzerRouter",
    "detect_language_from_extension",
    "get_supported_languages_info",
    "validate_submission",
]
