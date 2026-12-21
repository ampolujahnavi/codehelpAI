from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Wrap DRF errors into a consistent JSON envelope without leaking internals."""
    response = exception_handler(exc, context)
    if response is not None:
        detail = response.data
        if isinstance(detail, dict) and "detail" in detail and len(detail) == 1:
            message = str(detail["detail"])
        elif isinstance(detail, dict):
            message = "Validation or request error."
        else:
            message = str(detail)
        response.data = {
            "error": True,
            "message": message,
            "details": detail,
            "status_code": response.status_code,
        }
    return response
