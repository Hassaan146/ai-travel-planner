"""Authentication service (SAAS_SPEC §2). Register / login / current-user logic."""

from __future__ import annotations

from app.core.auth import create_access_token, hash_password, verify_password
from app.core.errors import AppError
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import (
    AuthResponse,
    LoginRequest,
    Plan,
    RegisterRequest,
    Role,
    User,
    UserInDB,
)


class AuthConflictError(AppError):
    status_code = 409
    client_message = "An account with this email already exists."


class InvalidCredentialsError(AppError):
    status_code = 401
    client_message = "Incorrect email or password."


def register(payload: RegisterRequest, repo: AccountRepository) -> AuthResponse:
    if repo.get_user_by_email(payload.email):
        raise AuthConflictError()
    # Admin accounts cannot be self-registered (seeded only).
    role = Role.business if payload.role == Role.business else Role.user
    user = UserInDB(
        email=payload.email,
        full_name=payload.full_name,
        role=role,
        plan=Plan.free,
        password_hash=hash_password(payload.password),
    )
    repo.create_user(user)
    public = User(**user.model_dump(exclude={"password_hash"}))
    return AuthResponse(token=create_access_token(public), user=public)


def login(payload: LoginRequest, repo: AccountRepository) -> AuthResponse:
    user = repo.get_user_by_email(payload.email)
    if not user or not verify_password(payload.password, user.password_hash):
        raise InvalidCredentialsError()
    public = User(**user.model_dump(exclude={"password_hash"}))
    return AuthResponse(token=create_access_token(public), user=public)
