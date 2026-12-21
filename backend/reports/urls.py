from django.urls import path
from .views import (
    FindingAIExplainView,
    ReportCompareView,
    ReportDetailView,
    ReportExportView,
    ReportHistoryListView,
)

urlpatterns = [
    path("", ReportHistoryListView.as_view(), name="reports-list"),
    path("compare/", ReportCompareView.as_view(), name="reports-compare"),
    path("<uuid:analysis_id>/", ReportDetailView.as_view(), name="reports-detail"),
    path("<uuid:analysis_id>/export/", ReportExportView.as_view(), name="reports-export"),
    path(
        "<uuid:analysis_id>/findings/<int:finding_id>/explain/",
        FindingAIExplainView.as_view(),
        name="finding-ai-explain",
    ),
]
