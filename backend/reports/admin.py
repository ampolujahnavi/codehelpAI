from django.contrib import admin
from .models import Analysis, AnalyzerExecution, Finding


@admin.register(Analysis)
class AnalysisAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "filename", "language", "status", "total_issues", "created_at")
    list_filter = ("language", "status", "source_type")
    search_fields = ("filename", "user__username", "user__email")


@admin.register(Finding)
class FindingAdmin(admin.ModelAdmin):
    list_display = ("id", "analysis", "analyzer_name", "severity", "category", "rule_id", "line_number")
    list_filter = ("analyzer_name", "severity", "category")
    search_fields = ("rule_id", "title", "message")


@admin.register(AnalyzerExecution)
class AnalyzerExecutionAdmin(admin.ModelAdmin):
    list_display = ("id", "analysis", "analyzer_name", "execution_status", "execution_duration_ms", "findings_count")
    list_filter = ("analyzer_name", "execution_status")
