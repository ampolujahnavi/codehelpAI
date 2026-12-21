from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Lightweight health-check endpoint reporting API and database status."""
    from django.db import connections
    from django.db.utils import OperationalError

    db_ok = True
    db_error = None
    try:
        connections["default"].ensure_connection()
    except OperationalError as exc:
        db_ok = False
        db_error = str(exc)

    return Response(
        {
            "status": "ok" if db_ok else "degraded",
            "service": "CodeGuard AI API",
            "database": "mysql",
            "database_connected": db_ok,
            "database_error": db_error if db_error else None,
        },
        status=200 if db_ok else 503,
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/analysis/", include("analysis.urls")),
    path("api/reports/", include("reports.urls")),
    path("api/dashboard/", include("dashboard.urls")),
]
