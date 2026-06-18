from fastapi import APIRouter, Depends

from app.core.auth import get_current_user
from app.dependencies import get_account_repo
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import AuthResponse, LoginRequest, RegisterRequest, User
from app.services import auth_service

router = APIRouter()


@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest, repo: AccountRepository = Depends(get_account_repo)) -> AuthResponse:
    return auth_service.register(payload, repo)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, repo: AccountRepository = Depends(get_account_repo)) -> AuthResponse:
    return auth_service.login(payload, repo)


@router.get("/me", response_model=User)
def me(user: User = Depends(get_current_user)) -> User:
    return user
