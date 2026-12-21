from rest_framework import serializers
from .models import Analysis, AnalyzerExecution, Finding


class FindingSerializer(serializers.ModelSerializer):
    tool = serializers.CharField(source="analyzer_name", read_only=True)

    class Meta:
        model = Finding
        fields = (
            "id",
            "tool",
            "analyzer_name",
            "rule_id",
            "severity",
            "category",
            "title",
            "line_number",
            "column_number",
            "message",
            "suggested_fix",
            "recommendation_source",
            "code_snippet",
            "ai_explanation",
            "created_at",
        )


class AnalyzerExecutionSerializer(serializers.ModelSerializer):
    tool = serializers.CharField(source="analyzer_name", read_only=True)

    class Meta:
        model = AnalyzerExecution
        fields = (
            "id",
            "tool",
            "analyzer_name",
            "execution_status",
            "execution_duration_ms",
            "findings_count",
            "error_details",
            "completed_at",
        )


class AnalysisListSerializer(serializers.ModelSerializer):
    analysis_id = serializers.UUIDField(source="id", read_only=True)
    severity_summary = serializers.SerializerMethodField()

    class Meta:
        model = Analysis
        fields = (
            "analysis_id",
            "filename",
            "language",
            "file_extension",
            "source_type",
            "file_size_bytes",
            "status",
            "total_issues",
            "severity_summary",
            "analyzers_used",
            "created_at",
            "completed_at",
        )

    def get_severity_summary(self, obj: Analysis) -> dict:
        return {
            "critical": obj.critical_count,
            "high": obj.high_count,
            "medium": obj.medium_count,
            "low": obj.low_count,
        }


class AnalysisDetailSerializer(AnalysisListSerializer):
    findings = FindingSerializer(many=True, read_only=True)
    tool_executions = AnalyzerExecutionSerializer(source="executions", many=True, read_only=True)

    class Meta(AnalysisListSerializer.Meta):
        fields = AnalysisListSerializer.Meta.fields + (
            "coverage_note",
            "findings",
            "tool_executions",
        )
