"""C static analyzer using Semgrep."""

from .semgrep_base import SemgrepRuleAnalyzer


class CAnalyzer(SemgrepRuleAnalyzer):
    language = "C"
    ruleset_filename = "c.yml"
