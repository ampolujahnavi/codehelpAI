"""C++ static analyzer using Semgrep."""

from .semgrep_base import SemgrepRuleAnalyzer


class CppAnalyzer(SemgrepRuleAnalyzer):
    language = "C++"
    ruleset_filename = "cpp.yml"
