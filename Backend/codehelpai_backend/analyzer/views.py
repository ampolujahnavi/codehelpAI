
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .python_analyzer import analyze_python_code


@api_view(['GET'])
def home(request):
    return Response({
        "project": "codehelpAI",
        "message": "Welcome to codehelpAI API!",
        "status": "success"
    })


@api_view(['POST'])
def analyze_code(request):
    code = request.data.get("code", "")

    # Validate the submitted code
    if not isinstance(code, str) or not code.strip():
        return Response(
            {"error": "Please provide valid Python code."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(code) > 50000:
        return Response(
            {"error": "Code exceeds the maximum allowed size of 50,000 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        result = analyze_python_code(code)
        return Response(result, status=status.HTTP_200_OK)

    except Exception:
        return Response(
            {"error": "An unexpected error occurred during code analysis."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
