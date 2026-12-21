import uuid
from django.conf import settings
from django.db import models


class Analysis(models.Model):
    """Persisted static analysis report metadata stored in MySQL."""

    STATUS_COMPLETED = "completed"
    STATUS_PARTIAL = "partial"
    STATUS_FAILED = "failed"
    STATUS_CHOICES = [
        (STATUS_COMPLETED, "Completed"),
        (STATUS_PARTIAL, "Partial"),
        (STATUS_FAILED, "Failed"),
    ]

    SOURCE_UPLOAD = "upload"
    SOURCE_PASTE = "paste"
    SOURCE_CHOICES = [
        (SOURCE_UPLOAD, "File Upload"),
        (SOURCE_PASTE, "Pasted Code"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="analyses",
        db_index=True,
    )
    filename = models.CharField(max_length=255)
    language = models.CharField(max_length=32, db_index=True)
    file_extension = models.CharField(max_length=16)
    source_type = models.CharField(max_length=16, choices=SOURCE_CHOICES, default=SOURCE_PASTE)
    file_size_bytes = models.PositiveIntegerField(default=0)
    total_issues = models.PositiveIntegerField(default=0)
    critical_count = models.PositiveIntegerField(default=0)
    high_count = models.PositiveIntegerField(default=0)
    medium_count = models.PositiveIntegerField(default=0)
    low_count = models.PositiveIntegerField(default=0)
    analyzers_used = models.JSONField(default=list)
    coverage_note = models.CharField(max_length=500, blank=True, default="")
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default=STATUS_COMPLETED, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "cg_analyses"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"], name="idx_analysis_user_created"),
            models.Index(fields=["user", "language"], name="idx_analysis_user_lang"),
        ]

    def __str__(self) -> str:
        return f"{self.filename} ({self.language}) [{self.id}]"


class Finding(models.Model):
    """Normalized static analysis finding linked to an Analysis report."""

    SEVERITY_CHOICES = [
        ("CRITICAL", "Critical"),
        ("HIGH", "High"),
        ("MEDIUM", "Medium"),
        ("LOW", "Low"),
    ]

    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="findings",
        db_index=True,
    )
    analyzer_name = models.CharField(max_length=64, db_index=True)
    rule_id = models.CharField(max_length=160)
    severity = models.CharField(max_length=16, choices=SEVERITY_CHOICES, db_index=True)
    category = models.CharField(max_length=64, db_index=True)
    title = models.CharField(max_length=255)
    line_number = models.PositiveIntegerField(null=True, blank=True)
    column_number = models.PositiveIntegerField(null=True, blank=True)
    message = models.TextField()
    suggested_fix = models.TextField()
    recommendation_source = models.CharField(max_length=32, default="general_guidance")
    code_snippet = models.TextField(blank=True, default="")
    ai_explanation = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "cg_findings"
        ordering = ["id"]
        indexes = [
            models.Index(fields=["analysis", "severity"], name="idx_finding_analysis_sev"),
            models.Index(fields=["analysis", "category"], name="idx_finding_analysis_cat"),
        ]

    def __str__(self) -> str:
        return f"[{self.severity}] {self.analyzer_name} {self.rule_id} @ line {self.line_number}"


class AnalyzerExecution(models.Model):
    """Execution telemetry for each static analyzer tool invoked during an analysis."""

    STATUS_CHOICES = [
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("timeout", "Timeout"),
        ("unavailable", "Unavailable"),
    ]

    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="executions",
        db_index=True,
    )
    analyzer_name = models.CharField(max_length=64)
    execution_status = models.CharField(max_length=32, choices=STATUS_CHOICES)
    execution_duration_ms = models.PositiveIntegerField(default=0)
    findings_count = models.PositiveIntegerField(default=0)
    error_details = models.TextField(blank=True, default="")
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "cg_analyzer_executions"
        ordering = ["id"]

    def __str__(self) -> str:
        return f"{self.analyzer_name}: {self.execution_status} ({self.execution_duration_ms}ms)"
