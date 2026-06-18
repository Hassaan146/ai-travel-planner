"""Admin aggregation service (SAAS_SPEC §6).

Provides stats aggregation and manual review operations for the admin router.
Follows GRASP Information Expert: the repo holds all data; this service aggregates.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from app.core.errors import NotFoundError
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import Plan, Role, User
from app.models.business import AdminReviewDecision, AdminReviewRequest, Business, SponsorshipStatus


def get_stats(repo: AccountRepository) -> dict:
    """Aggregate platform stats: user counts, business statuses, and revenue.

    Returns a dict with:
      users_total, users_by_plan, users_by_role,
      businesses_by_status, revenue_usd.
    """
    users = repo.list_users()
    businesses = repo.list_businesses()
    invoices = repo.list_all_invoices()

    users_by_plan: dict[str, int] = {p.value: 0 for p in Plan}
    users_by_role: dict[str, int] = {r.value: 0 for r in Role}
    for u in users:
        users_by_plan[u.plan.value] = users_by_plan.get(u.plan.value, 0) + 1
        users_by_role[u.role.value] = users_by_role.get(u.role.value, 0) + 1

    businesses_by_status: dict[str, int] = {s.value: 0 for s in SponsorshipStatus}
    for b in businesses:
        businesses_by_status[b.sponsorship_status.value] = (
            businesses_by_status.get(b.sponsorship_status.value, 0) + 1
        )

    revenue_usd = sum(i.amount_usd for i in invoices)

    return {
        "users_total": len(users),
        "users_by_plan": users_by_plan,
        "users_by_role": users_by_role,
        "businesses_by_status": businesses_by_status,
        "revenue_usd": revenue_usd,
    }


def list_users_public(repo: AccountRepository) -> list[User]:
    """Return users with password_hash stripped (map UserInDB → User)."""
    return [
        User(**u.model_dump(exclude={"password_hash"}))
        for u in repo.list_users()
    ]


def apply_review(
    business_id: UUID,
    review: AdminReviewRequest,
    admin_id: UUID,
    repo: AccountRepository,
) -> Business:
    """Apply an admin approve/reject decision to a business."""
    business = repo.get_business(business_id)
    if not business:
        raise NotFoundError(f"Business {business_id} not found.")

    new_status = (
        SponsorshipStatus.approved
        if review.decision == AdminReviewDecision.approve
        else SponsorshipStatus.rejected
    )

    updated = business.model_copy(update={
        "sponsorship_status": new_status,
        "reviewed_by": admin_id,
        "reviewed_at": datetime.now(UTC),
        "review_note": review.note,
    })
    return repo.update_business(updated)
