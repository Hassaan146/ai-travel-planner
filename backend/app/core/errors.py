"""Application error hierarchy and FastAPI exception handlers.

Security doc §9 / §5: clients receive generic, safe messages; full detail is logged
server-side with the request id. Database/internal errors never leak schema or stack
traces to the client.
"""

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import get_logger, request_id_var

logger = get_logger("app.errors")


class AppError(Exception):
    """Base class for expected, client-safe application errors."""

    status_code: int = 400
    # Safe, generic message shown to the client.
    client_message: str = "The request could not be completed."

    def __init__(self, client_message: str | None = None, *, log_detail: str | None = None):
        if client_message:
            self.client_message = client_message
        self.log_detail = log_detail or self.client_message
        super().__init__(self.log_detail)


class NotFoundError(AppError):
    status_code = 404
    client_message = "The requested resource was not found."


class ValidationError(AppError):
    status_code = 422
    client_message = "The submitted data was invalid."


class UpstreamServiceError(AppError):
    """A dependency (DB, LLM, research, email) failed. Degrade gracefully where possible."""

    status_code = 502
    client_message = "A dependent service is temporarily unavailable. Please try again."


def _error_body(message: str) -> dict:
    return {"error": message, "request_id": request_id_var.get()}


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        logger.warning("AppError on %s %s: %s", request.method, request.url.path, exc.log_detail)
        return JSONResponse(status_code=exc.status_code, content=_error_body(exc.client_message))

    @app.exception_handler(RequestValidationError)
    async def _handle_validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        # 422 with field info is safe and useful; it does not leak internals.
        logger.info("Validation error on %s %s", request.method, request.url.path)
        # jsonable_encoder makes Pydantic's error objects (which may embed exceptions in
        # `ctx`) JSON-serializable.
        return JSONResponse(
            status_code=422,
            content={
                **_error_body("The submitted data was invalid."),
                "details": jsonable_encoder(exc.errors()),
            },
        )

    @app.exception_handler(StarletteHTTPException)
    async def _handle_http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content=_error_body(str(exc.detail)))

    @app.exception_handler(Exception)
    async def _handle_unexpected(request: Request, exc: Exception) -> JSONResponse:
        # Full detail to logs only. Generic message to the client.
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(status_code=500, content=_error_body("Something went wrong."))
