"""Rate limiting (security doc §2).

Uses slowapi (FastAPI-native wrapper over limits). General API and AI endpoints get
separate ceilings to protect against runaway AI costs. When slowapi is unavailable the
limiter degrades to a no-op so the app still boots (graceful degradation).
"""

from app.core.config import settings

try:
    from slowapi import Limiter
    from slowapi.util import get_remote_address

    _SLOWAPI_AVAILABLE = True
except Exception:  # pragma: no cover - optional dependency safety net
    _SLOWAPI_AVAILABLE = False


def _key_func(request):  # noqa: ANN001
    # Per-IP keying; an authenticated layer could swap this for per-user.
    from slowapi.util import get_remote_address  # local import for the no-op path

    return get_remote_address(request)


if _SLOWAPI_AVAILABLE:
    limiter = Limiter(
        key_func=get_remote_address,
        default_limits=[settings.rate_limit_default] if settings.rate_limit_enabled else [],
        enabled=settings.rate_limit_enabled,
    )
else:  # pragma: no cover

    class _NoopLimiter:
        enabled = False

        def limit(self, *_args, **_kwargs):
            def decorator(func):
                return func

            return decorator

    limiter = _NoopLimiter()

# Decorator alias used by AI-heavy routes to apply the stricter ceiling.
ai_rate_limit = limiter.limit(settings.rate_limit_ai) if settings.rate_limit_enabled else (lambda f: f)
