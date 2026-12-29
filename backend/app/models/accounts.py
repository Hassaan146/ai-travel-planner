"""User, plan, subscription, invoice, and usage models (SAAS_SPEC §3)."""

from datetime import UTC, datetime
from enum import Enum
from uuid import UUID, uuid4

from pydantic import BaseModel, EmailStr, Field


def _now() -> datetime:
    return datetime.now(UTC)


class Role(str, Enum):
    user = "user"
    business = "business"
    admin = "admin"


class Plan(str, Enum):
    free = "free"
    pro = "pro"


# ---- User ----

class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=120)
    role: Role = Role.user
    plan: Plan = Plan.free


class User(UserBase):
    id: UUID = Field(default_factory=uuid4)
    created_at: datetime = Field(default_factory=_now)


class UserInDB(User):
    """Internal: carries the password hash. Never returned to clients."""

    password_hash: str


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=120)
    # Allow self-registering as a traveller or a business; admins are seeded only.
    role: Role = Role.user


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthResponse(BaseModel):
    token: str
    user: User


# ---- Billing ----

class SubscriptionStatus(str, Enum):
    active = "active"
    canceled = "canceled"


class Subscription(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    user_id: UUID
    plan: Plan
    status: SubscriptionStatus = SubscriptionStatus.active
    price_usd: int
    provider: str = "simulated"  # "simulated" | "stripe"
    provider_ref: str | None = None
    started_at: datetime = Field(default_factory=_now)
    current_period_end: datetime
    created_at: datetime = Field(default_factory=_now)


class Invoice(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    user_id: UUID
    subscription_id: UUID | None = None
    amount_usd: int
    plan: Plan
    status: str = "paid"
    provider: str = "simulated"
    period_start: datetime = Field(default_factory=_now)
    period_end: datetime
    created_at: datetime = Field(default_factory=_now)


class SubscribeRequest(BaseModel):
    plan: Plan = Plan.pro


class BillingResult(BaseModel):
    subscription: Subscription
    invoice: Invoice
    user: User


class UsageSnapshot(BaseModel):
    plan: Plan
    limit: int
    used: int
    remaining: int
    resets_at: str


class PlanInfo(BaseModel):
    plan: Plan
    price_usd: int
    daily_limit: int
    features: list[str]
