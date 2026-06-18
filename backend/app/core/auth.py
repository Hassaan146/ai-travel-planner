"""Built-in authentication: password hashing, JWT, and FastAPI guards (SAAS_SPEC §2).

Password hashing uses stdlib `hashlib.pbkdf2_hmac` (no extra dependency) with a per-password
salt and 200k iterations — never plaintext (security doc §4). JWTs are HS256 via PyJWT.
Works identically in zero-key (in-memory) mode and with Supabase.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt
from fastapi import Depends, Request

from app.core.config import settings
from app.core.errors import AppError
from app.core.passwords import hash_password, verify_password  # re-exported
from app.dependencies import get_account_repo
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import Role, User, UserInDB

__all__ = [
    "hash_password",
    "verify_password",
    "create_access_token",
    "decode_token",
    "get_current_user",
    "get_optional_user",
    "require_role",
    "require_admin",
    "AuthError",
    "ForbiddenError",
]


class AuthError(AppError):
    status_code = 401
    client_message = "Authentication required."


class ForbiddenError(AppError):
    status_code = 403
    client_message = "You do not have access to this resource."


# ---- JWT ----

def create_access_token(user: User | UserInDB) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role.value,
        "plan": user.plan.value,
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except jwt.PyJWTError as exc:  # expired / invalid signature / malformed
        raise AuthError("Invalid or expired session. Please sign in again.") from exc


# ---- FastAPI dependencies ----

def _bearer_token(request: Request) -> str | None:
    header = request.headers.get("Authorization") or request.headers.get("authorization")
    if not header or not header.lower().startswith("bearer "):
        return None
    return header.split(" ", 1)[1].strip()


def get_current_user(
    request: Request, repo: AccountRepository = Depends(get_account_repo)
) -> User:
    token = _bearer_token(request)
    if not token:
        raise AuthError()
    payload = decode_token(token)
    user = repo.get_user_by_id(UUID(payload["sub"]))
    if not user:
        raise AuthError("Account no longer exists.")
    return User(**user.model_dump(exclude={"password_hash"}))


def get_optional_user(
    request: Request, repo: AccountRepository = Depends(get_account_repo)
) -> User | None:
    if not _bearer_token(request):
        return None
    try:
        return get_current_user(request, repo)
    except AppError:
        return None


def require_role(*roles: Role):
    """Dependency factory — ensures the current user has one of the given roles."""

    def _guard(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise ForbiddenError()
        return user

    return _guard


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != Role.admin:
        raise ForbiddenError("Admin access required.")
    return user
