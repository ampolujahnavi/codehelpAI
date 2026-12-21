from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from reports.models import Analysis
from reports.serializers import AnalysisListSerializer


class DashboardSummaryView(APIView):
    """Return real MySQL-driven statistics and recent activity for the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user_analyses = Analysis.objects.filter(user=request.user)

        totals = user_analyses.aggregate(
            total_analyses=Count("id"),
            total_issues=Sum("total_issues"),
            critical=Sum("critical_count"),
            high=Sum("high_count"),
            medium=Sum("medium_count"),
            low=Sum("low_count"),
        )

        language_rows = (
            user_analyses.values("language")
            .annotate(analyses=Count("id"), issues=Sum("total_issues"))
            .order_by("-analyses", "language")
        )

        activity_rows = (
            user_analyses.annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(analyses=Count("id"), issues=Sum("total_issues"))
            .order_by("date")
        )

        recent = user_analyses[:5]

        return Response(
            {
                "total_analyses": totals["total_analyses"] or 0,
                "total_issues": totals["total_issues"] or 0,
                "severity_summary": {
                    "critical": totals["critical"] or 0,
                    "high": totals["high"] or 0,
                    "medium": totals["medium"] or 0,
                    "low": totals["low"] or 0,
                },
                "language_breakdown": [
                    {
                        "language": row["language"],
                        "analyses": row["analyses"],
                        "issues": row["issues"] or 0,
                    }
                    for row in language_rows
                ],
                "activity_over_time": [
                    {
                        "date": row["date"].isoformat() if row["date"] else "",
                        "analyses": row["analyses"],
                        "issues": row["issues"] or 0,
                    }
                    for row in activity_rows
                ],
                "recent_reports": AnalysisListSerializer(recent, many=True).data,
            }
        )
