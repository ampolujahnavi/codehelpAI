from django.urls import path
from .views import DetectLanguageView, SubmitAnalysisView, SupportedLanguagesView

urlpatterns = [
    path("languages/", SupportedLanguagesView.as_view(), name="analysis-languages"),
    path("detect-language/", DetectLanguageView.as_view(), name="analysis-detect-language"),
    path("submit/", SubmitAnalysisView.as_view(), name="analysis-submit"),
]
