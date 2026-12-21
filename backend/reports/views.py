from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
import json

from .ai_service import (
    AIExplanationFailedError,
    AIExplanationUnavailableError,
    generate_finding_explanation,
    is_ai_configured,
)
from .models import Analysis, Finding
from .serializers import AnalysisDetailSerializer, AnalysisListSerializer


class ReportHistoryListView(generics.ListAPIView):
    """Paginated, filterable analysis history belonging strictly to the authenticated user."""

    serializer_class = AnalysisListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Analysis.objects.filter(user=self.request.user)
        q = self.request.query_params.get("q", "").strip()
        language = self.request.query_params.get("language", "").strip()
        status_filter = self.request.query_params.get("status", "").strip()
        severity = self.request.query_params.get("severity", "").strip().upper()

        if q:
            qs = qs.filter(Q(filename__icontains=q) | Q(language__icontains=q))
        if language:
            qs = qs.filter(language__iexact=language)
        if status_filter:
            qs = qs.filter(status__iexact=status_filter)
        if severity == "CRITICAL":
            qs = qs.filter(critical_count__gt=0)
        elif severity == "HIGH":
            qs = qs.filter(high_count__gt=0)
        elif severity == "MEDIUM":
            qs = qs.filter(medium_count__gt=0)
        elif severity == "LOW":
            qs = qs.filter(low_count__gt=0)
        return qs


class ReportDetailView(generics.RetrieveDestroyAPIView):
    """Retrieve or delete a single analysis report owned by the authenticated user."""

    serializer_class = AnalysisDetailSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    lookup_url_kwarg = "analysis_id"

    def get_queryset(self):
        return Analysis.objects.filter(user=self.request.user).prefetch_related("findings", "executions")

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({"message": "Report deleted successfully."}, status=status.HTTP_200_OK)


class ReportExportView(APIView):
    """Download a JSON export of an analysis report owned by the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request, analysis_id):
        analysis = get_object_or_404(
            Analysis.objects.prefetch_related("findings", "executions"),
            id=analysis_id,
            user=request.user,
        )
        payload = AnalysisDetailSerializer(analysis).data
        content = json.dumps(payload, indent=2, default=str)
        response = HttpResponse(content, content_type="application/json")
        safe_name = analysis.filename.replace('"', "")
        response["Content-Disposition"] = f'attachment; filename="codeguard-report-{safe_name}.json"'
        return response


class ReportCompareView(APIView):
    """Compare two analysis reports owned by the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        left_id = request.query_params.get("left")
        right_id = request.query_params.get("right")
        if not left_id or not right_id:
            return Response(
                {"error": True, "message": "Provide both 'left' and 'right' analysis IDs."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        left = get_object_or_404(Analysis.objects.prefetch_related("findings"), id=left_id, user=request.user)
        right = get_object_or_404(Analysis.objects.prefetch_related("findings"), id=right_id, user=request.user)

        def _sig(f: Finding) -> tuple:
            return (f.analyzer_name, f.rule_id, f.line_number, f.message)

        left_sigs = {_sig(f) for f in left.findings.all()}
        right_sigs = {_sig(f) for f in right.findings.all()}

        return Response(
            {
                "left": AnalysisListSerializer(left).data,
                "right": AnalysisListSerializer(right).data,
                "delta": {
                    "total_issues": right.total_issues - left.total_issues,
                    "critical": right.critical_count - left.critical_count,
                    "high": right.high_count - left.high_count,
                    "medium": right.medium_count - left.medium_count,
                    "low": right.low_count - left.low_count,
                    "resolved_count": len(left_sigs - right_sigs),
                    "new_count": len(right_sigs - left_sigs),
                    "unchanged_count": len(left_sigs & right_sigs),
                },
            }
        )


class FindingAIExplainView(APIView):
    """Generate or return an optional AI explanation for a single finding."""

    permission_classes = [IsAuthenticated]

    def post(self, request, analysis_id, finding_id):
        analysis = get_object_or_404(Analysis, id=analysis_id, user=request.user)
        finding = get_object_or_404(Finding, id=finding_id, analysis=analysis)

        if finding.ai_explanation and not request.data.get("refresh"):
            return Response(
                {
                    "finding_id": finding.id,
                    "ai_configured": is_ai_configured(),
                    "ai_explanation": finding.ai_explanation,
                }
            )

        try:
            explanation = generate_finding_explanation(finding, analysis.language)
        except AIExplanationUnavailableError as exc:
            return Response(
                {
                    "error": True,
                    "ai_configured": False,
                    "message": str(exc),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except AIExplanationFailedError as exc:
            return Response(
                {
                    "error": True,
                    "ai_configured": True,
                    "message": str(exc),
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        finding.ai_explanation = explanation
        finding.save(update_fields=["ai_explanation"])
        return Response(
            {
                "finding_id": finding.id,
                "ai_configured": True,
                "ai_explanation": explanation,
            }
        )
