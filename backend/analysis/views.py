import uuid
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from analyzers import AnalyzerRouter, detect_language_from_extension, get_supported_languages_info, validate_submission
from analyzers.language_detector import SubmissionValidationError
from reports.ai_service import is_ai_configured
from reports.models import Analysis, AnalyzerExecution, Finding
from reports.serializers import AnalysisDetailSerializer


class SupportedLanguagesView(APIView):
    """Public metadata endpoint listing supported languages, extensions, and tools."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "languages": get_supported_languages_info(),
                "max_upload_size_bytes": settings.MAX_UPLOAD_SIZE_BYTES,
                "ai_explanation_available": is_ai_configured(),
            }
        )


class DetectLanguageView(APIView):
    """Detect programming language from an uploaded filename without executing code."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        filename = str(request.data.get("filename") or "").strip()
        language, ext = detect_language_from_extension(filename)
        return Response(
            {
                "filename": filename,
                "extension": ext,
                "detected_language": language,
                "supported": bool(language),
            }
        )


class SubmitAnalysisView(APIView):
    """
    Validate uploaded or pasted source code, run isolated static analysis,
    normalize findings, persist report in MySQL, and return the consolidated report.
    """

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        uploaded_file = request.FILES.get("file")
        selected_language = request.data.get("language") or None

        try:
            if uploaded_file is not None:
                # Reject oversized uploads early before reading whole buffer
                if uploaded_file.size > settings.MAX_UPLOAD_SIZE_BYTES:
                    raise SubmissionValidationError(
                        f"File size ({uploaded_file.size} bytes) exceeds maximum allowed limit "
                        f"({settings.MAX_UPLOAD_SIZE_BYTES} bytes)."
                    )
                raw_bytes = uploaded_file.read()
                validated = validate_submission(
                    raw_bytes=raw_bytes,
                    filename=uploaded_file.name,
                    selected_language=selected_language,
                    max_size_bytes=settings.MAX_UPLOAD_SIZE_BYTES,
                )
            else:
                code = request.data.get("code")
                filename = request.data.get("filename") or None
                validated = validate_submission(
                    code=code,
                    filename=filename,
                    selected_language=selected_language,
                    max_size_bytes=settings.MAX_UPLOAD_SIZE_BYTES,
                )
        except SubmissionValidationError as exc:
            return Response(
                {"error": True, "message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        analysis_uuid = uuid.uuid4()
        router = AnalyzerRouter()
        report_payload = router.run_analysis(
            analysis_id=str(analysis_uuid),
            filename=validated["filename"],
            language=validated["language"],
            extension=validated["extension"],
            code=validated["code"],
        )

        severity_summary = report_payload["severity_summary"]

        with transaction.atomic():
            analysis_obj = Analysis.objects.create(
                id=analysis_uuid,
                user=request.user,
                filename=validated["filename"],
                language=validated["language"],
                file_extension=validated["extension"],
                source_type=validated["source_type"],
                file_size_bytes=validated["size_bytes"],
                total_issues=report_payload["total_issues"],
                critical_count=severity_summary["critical"],
                high_count=severity_summary["high"],
                medium_count=severity_summary["medium"],
                low_count=severity_summary["low"],
                analyzers_used=report_payload["analyzers_used"],
                coverage_note=report_payload["coverage_note"],
                status=report_payload["status"],
                completed_at=timezone.now(),
            )

            finding_models = [
                Finding(
                    analysis=analysis_obj,
                    analyzer_name=item["tool"],
                    rule_id=item["rule_id"][:160],
                    severity=item["severity"],
                    category=item["category"],
                    title=item["title"][:255],
                    line_number=item["line_number"],
                    column_number=item["column_number"],
                    message=item["message"],
                    suggested_fix=item["suggested_fix"],
                    recommendation_source=item["recommendation_source"],
                    code_snippet=item["code_snippet"],
                )
                for item in report_payload["findings"]
            ]
            if finding_models:
                Finding.objects.bulk_create(finding_models)

            exec_models = [
                AnalyzerExecution(
                    analysis=analysis_obj,
                    analyzer_name=exec_item["tool"],
                    execution_status=exec_item["status"],
                    execution_duration_ms=exec_item["duration_ms"],
                    findings_count=exec_item["findings_count"],
                    error_details=exec_item["error_message"],
                )
                for exec_item in report_payload["tool_executions"]
            ]
            if exec_models:
                AnalyzerExecution.objects.bulk_create(exec_models)

        saved_obj = Analysis.objects.prefetch_related("findings", "executions").get(id=analysis_obj.id)
        data = AnalysisDetailSerializer(saved_obj).data
        data["ai_explanation_available"] = is_ai_configured()
        return Response(data, status=status.HTTP_201_CREATED)
