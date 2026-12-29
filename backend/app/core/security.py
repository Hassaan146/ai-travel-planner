"""Security middleware and input-sanitization helpers.

Implements:
- HTTP security headers (security doc §7): CSP, HSTS, X-Frame-Options, nosniff,
  Referrer-Policy, and removal of X-Powered-By style fingerprinting.
- Per-request correlation id (logging / error responses).
- Prompt-injection stripping for untrusted research text before it reaches the LLM
  (security doc, AI/LLM rules + blueprint §16 "AI-Specific Security").
"""

import re
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.config import settings
from app.core.logging import request_id_var

_SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    # API returns JSON only; a tight CSP is safe and cheap.
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
}


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Assigns/propagates a request id and applies security headers to every response."""

    async def dispatch(self, request: Request, call_next):
        rid = request.headers.get("X-Request-ID") or uuid.uuid4().hex
        token = request_id_var.set(rid)
        try:
            response: Response = await call_next(request)
        finally:
            request_id_var.reset(token)

        for header, value in _SECURITY_HEADERS.items():
            response.headers.setdefault(header, value)
        if settings.is_production:
            response.headers.setdefault(
                "Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload"
            )
        response.headers["X-Request-ID"] = rid
        # MutableHeaders has no .pop(); delete defensively to avoid framework fingerprinting.
        if "X-Powered-By" in response.headers:
            del response.headers["X-Powered-By"]
        return response


# --- Prompt-injection defense for untrusted retrieved content ---

# Phrases commonly used to hijack an LLM via retrieved web text.
_INJECTION_PATTERNS = [
    re.compile(r"(?i)\bignore\s+(all\s+)?(previous|prior|above)\s+instructions?\b"),
    re.compile(r"(?i)\bdisregard\s+(all\s+)?(previous|prior|the)\s+\w+"),
    re.compile(r"(?i)\byou\s+are\s+now\b"),
    re.compile(r"(?i)\bsystem\s*prompt\b"),
    re.compile(r"(?i)\bact\s+as\s+(an?\s+)?(?:dan|jailbreak)"),
    re.compile(r"(?i)</?(system|assistant|user)>"),
]


def sanitize_untrusted_text(text: str, *, max_len: int = 600) -> str:
    """Neutralize prompt-injection attempts in retrieved/third-party text.

    Strips known injection phrases, removes control characters, and truncates. The result
    is safe to embed inside an LLM prompt as *data*, not as instructions.
    """
    if not text:
        return ""
    cleaned = text
    for pattern in _INJECTION_PATTERNS:
        cleaned = pattern.sub("[redacted]", cleaned)
    # Drop control characters that could break prompt framing.
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", " ", cleaned)
    cleaned = cleaned.strip()
    if len(cleaned) > max_len:
        cleaned = cleaned[:max_len].rstrip() + "…"
    return cleaned
