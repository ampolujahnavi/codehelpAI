
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .python_analyzer import analyze_python_code
from .javascript_analyzer import analyze_javascript_code


@api_view(['GET'])
def home(request):
    return Response({
        "project": "codehelpAI",
        "message": "Welcome to codehelpAI API!",
        "supported_languages": ["Python", "JavaScript"],
        "status": "success"
    })


@api_view(['POST'])
def analyze_code(request):
    code = request.data.get("code", "")
    language = request.data.get("language", "python")

    if not isinstance(code, str) or not code.strip():
        return Response(
            {"error": "Please provide valid source code."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(code) > 50000:
        return Response(
            {"error": "Code exceeds the maximum allowed size of 50,000 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not isinstance(language, str):
        return Response(
            {"error": "Language must be a string."},
            status=status.HTTP_400_BAD_REQUEST
        )

    language = language.strip().lower()

    analyzers = {
        "python": analyze_python_code,
        "javascript": analyze_javascript_code,
        "js": analyze_javascript_code
    }

    if language not in analyzers:
        return Response(
            {"error": "Unsupported language. Supported languages: Python, JavaScript."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        result = analyzers[language](code)
        return Response(result, status=status.HTTP_200_OK)

    except ValueError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_400_BAD_REQUEST
        )

    except Exception:
        return Response(
            {"error": "An unexpected error occurred during code analysis."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
