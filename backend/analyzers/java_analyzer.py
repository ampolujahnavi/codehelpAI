"""Java static analyzer using Semgrep."""

from .semgrep_base import SemgrepRuleAnalyzer


class JavaAnalyzer(SemgrepRuleAnalyzer):
    language = "Java"
    ruleset_filename = "java.yml"
