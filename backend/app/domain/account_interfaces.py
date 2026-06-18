"""Account/billing/business persistence boundary (SAAS_SPEC §3-§4).

Kept separate from `TravelRepository` (Interface Segregation) so the recommendation domain
and the SaaS domain evolve independently. Concrete impls: in-memory (zero-key) and Supabase.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from uuid import UUID

from app.models.accounts import Invoice, Subscription, UserInDB
from app.models.business import Business, SponsorshipStatus


class AccountRepository(ABC):
    # ---- Users ----
    @abstractmethod
    def create_user(self, user: UserInDB) -> UserInDB: ...

    @abstractmethod
    def get_user_by_id(self, user_id: UUID) -> UserInDB | None: ...

    @abstractmethod
    def get_user_by_email(self, email: str) -> UserInDB | None: ...

    @abstractmethod
    def update_user(self, user: UserInDB) -> UserInDB: ...

    @abstractmethod
    def list_users(self) -> list[UserInDB]: ...

    # ---- Subscriptions ----
    @abstractmethod
    def create_subscription(self, subscription: Subscription) -> Subscription: ...

    @abstractmethod
    def get_active_subscription(self, user_id: UUID) -> Subscription | None: ...

    @abstractmethod
    def update_subscription(self, subscription: Subscription) -> Subscription: ...

    @abstractmethod
    def list_subscriptions(self, user_id: UUID) -> list[Subscription]: ...

    @abstractmethod
    def list_all_subscriptions(self) -> list[Subscription]: ...

    # ---- Invoices ----
    @abstractmethod
    def create_invoice(self, invoice: Invoice) -> Invoice: ...

    @abstractmethod
    def list_invoices(self, user_id: UUID) -> list[Invoice]: ...

    @abstractmethod
    def list_all_invoices(self) -> list[Invoice]: ...

    # ---- Usage (daily quota) ----
    @abstractmethod
    def increment_usage(self, user_id: UUID, day: str) -> int:
        """Increment and return today's run count for the user."""

    @abstractmethod
    def get_usage(self, user_id: UUID, day: str) -> int: ...

    # ---- Businesses ----
    @abstractmethod
    def create_business(self, business: Business) -> Business: ...

    @abstractmethod
    def get_business(self, business_id: UUID) -> Business | None: ...

    @abstractmethod
    def get_business_by_owner(self, owner_user_id: UUID) -> Business | None: ...

    @abstractmethod
    def update_business(self, business: Business) -> Business: ...

    @abstractmethod
    def list_businesses(self, status: SponsorshipStatus | None = None) -> list[Business]: ...

    @abstractmethod
    def list_approved_sponsored(
        self, country: str | None = None, category: str | None = None
    ) -> list[Business]: ...
