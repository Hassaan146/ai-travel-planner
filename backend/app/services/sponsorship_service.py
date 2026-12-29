"""Sponsorship assessment service (SAAS_SPEC §4).

Orchestrates the AI-powered business quality assessment pipeline:
1. Set status to under_review.
2. Research the business via ResearchGateway (Tavily, degrades to empty).
3. Compute deterministic quality signals + optional LLM refinement.
4. Apply decision policy: >=80 + research → approved; <50 → rejected; else under_review.

Designed for GRASP Information Expert / GoF Strategy: the policy lives here, not in the router.
"""

from __future__ import annotations

import logging
from uuid import UUID

from app.core.security import sanitize_untrusted_text
from app.domain.account_interfaces import AccountRepository
from app.models.business import Business, SponsorshipStatus
from app.services.ai_service import get_llm_client
from app.services.research_service import get_research_gateway

logger = logging.getLogger("app.sponsorship")

# ---------- deterministic signal helpers ----------

def _deterministic_score(business: Business, research_count: int) -> tuple[int, dict]:
    """Return (raw_score 0-100, signals_dict).

    Signals:
      has_website:       +20
      description_rich:  +20 (>=100 chars)
      contact_email:     +15
      valid_category:    +15
      research_found:    +20 (at least 1 research source)
      city_present:      +10
    """
    signals: dict[str, bool] = {}

    signals["has_website"] = bool(business.website and business.website.strip())
    signals["description_rich"] = len(business.description.strip()) >= 100
    signals["contact_email"] = bool(business.contact_email)
    signals["valid_category"] = True  # always true — Pydantic enforces the enum
    signals["research_found"] = research_count > 0
    signals["city_present"] = bool(business.city and business.city.strip())

    weights = {
        "has_website": 20,
        "description_rich": 20,
        "contact_email": 15,
        "valid_category": 15,
        "research_found": 20,
        "city_present": 10,
    }

    score = sum(weights[k] for k, v in signals.items() if v)
    return score, signals


def _llm_refine_score(business: Business, research_snippets: list[str], base_score: int) -> int | None:
    """Ask the LLM for a 0-100 reputation/quality score. Returns None on any failure."""
    client = get_llm_client()
    if not client.available:
        return None

    # Sanitize all research text before embedding in a prompt (security doc, AI/LLM rules).
    safe_snippets = [sanitize_untrusted_text(s, max_len=400) for s in research_snippets[:3]]
    research_block = "\n---\n".join(safe_snippets) if safe_snippets else "(no research available)"

    safe_name = sanitize_untrusted_text(business.name, max_len=160)
    safe_desc = sanitize_untrusted_text(business.description, max_len=600)
    safe_website = sanitize_untrusted_text(business.website or "", max_len=200)

    system = (
        "You are a business quality assessor. Respond with ONLY a single integer between 0 and 100 "
        "representing the quality/reputation score. No explanation, no text, just the number."
    )
    prompt = (
        f"Business name: {safe_name}\n"
        f"Category: {business.category.value}\n"
        f"Country/City: {business.country}, {business.city or 'N/A'}\n"
        f"Website: {safe_website}\n"
        f"Description: {safe_desc}\n\n"
        f"Research snippets:\n{research_block}\n\n"
        f"Deterministic base score: {base_score}/100\n"
        "Rate this business quality 0-100:"
    )

    try:
        raw = client.complete(system=system, prompt=prompt, max_tokens=10)
        if raw is None:
            return None
        # Validate: extract first integer in output (0-100).
        import re
        m = re.search(r"\b(\d{1,3})\b", raw.strip())
        if m:
            val = int(m.group(1))
            return max(0, min(100, val))
    except Exception as exc:
        logger.warning("LLM score refinement failed (%s); using deterministic score", type(exc).__name__)
    return None


# ---------- public API ----------

def assess(business: Business, repo: AccountRepository) -> Business:
    """Run the full assessment pipeline and persist the updated Business.

    Always returns without raising — any research/LLM failure degrades gracefully
    to under_review with low confidence (SAAS_SPEC §4 point 4).
    """
    # Step 1: mark under_review immediately.
    business = business.model_copy(update={"sponsorship_status": SponsorshipStatus.under_review})

    # Step 2: research via ResearchGateway.
    research_snippets: list[str] = []
    try:
        gw = get_research_gateway()
        sources = gw.fetch_sources({
            "country": business.country,
            "city_or_region": business.city or business.country,
            "name": business.name,
            "website": business.website or "",
        })
        research_snippets = [s.summary for s in sources if s.summary]
    except Exception as exc:
        logger.warning("Research gateway error for business %s: %s", business.id, exc)
        sources = []

    research_count = len(research_snippets)

    # Step 3a: deterministic score.
    base_score, signals = _deterministic_score(business, research_count)

    # Step 3b: optional LLM refinement.
    llm_score = _llm_refine_score(business, research_snippets, base_score)
    if llm_score is not None:
        # Blend: 60% LLM + 40% deterministic (LLM has more context but must not dominate).
        quality_score = round(0.6 * llm_score + 0.4 * base_score)
        confidence = "high" if research_count > 0 else "medium"
        summary = f"LLM-refined score (base={base_score}, llm={llm_score})."
    else:
        quality_score = base_score
        confidence = "high" if research_count > 0 else "low"
        summary = f"Deterministic score (no LLM). Research sources: {research_count}."

    ai_assessment = {
        "signals": signals,
        "summary": summary,
        "confidence": confidence,
        "research_count": research_count,
    }

    # Step 4: decision policy (SAAS_SPEC §4).
    if quality_score >= 80 and research_count > 0:
        status = SponsorshipStatus.approved
    elif quality_score < 50:
        status = SponsorshipStatus.rejected
    else:
        # 50-79, or no research → stays under_review for human admin.
        status = SponsorshipStatus.under_review

    updated = business.model_copy(update={
        "sponsorship_status": status,
        "quality_score": quality_score,
        "ai_assessment": ai_assessment,
    })

    return repo.update_business(updated)
