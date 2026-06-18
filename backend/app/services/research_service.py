"""Tavily research adapter (GoF: Adapter; blueprint §9 Node 4).

Retrieved web content is treated as UNTRUSTED (security doc, AI/LLM rules): every snippet
is passed through `sanitize_untrusted_text` before it is stored or later embedded in an LLM
prompt. Any failure degrades to an empty source list — the recommendation still returns
from seed data (blueprint §15 "API Failure").
"""

from __future__ import annotations

from datetime import UTC, datetime
from functools import lru_cache
from typing import Any

import httpx

from app.core.config import settings
from app.core.logging import get_logger
from app.core.security import sanitize_untrusted_text
from app.domain.interfaces import ResearchGateway
from app.models.travel import SourceReference

logger = get_logger("app.research")


class TavilyResearchGateway(ResearchGateway):
    def fetch_sources(self, destination: dict[str, Any]) -> list[SourceReference]:
        if not settings.tavily_api_key:
            return []

        query = (
            f"{destination['country']} {destination['city_or_region']} travel safety hotels "
            "visa tourism reviews latest"
        )
        try:
            with httpx.Client(timeout=8) as client:
                response = client.post(
                    "https://api.tavily.com/search",
                    json={
                        "api_key": settings.tavily_api_key,
                        "query": query,
                        "search_depth": "basic",
                        "max_results": 3,
                        "include_answer": False,
                    },
                )
                response.raise_for_status()
                data = response.json()
        except Exception as exc:
            logger.warning("Tavily research unavailable (%s); using seed data", type(exc).__name__)
            return []

        sources: list[SourceReference] = []
        for result in data.get("results", [])[:3]:
            summary = sanitize_untrusted_text(result.get("content") or "Live research source.")
            sources.append(
                SourceReference(
                    title=sanitize_untrusted_text(result.get("title") or "Tavily travel source", max_len=160),
                    url=result.get("url") or "https://www.tavily.com",
                    source_type="tavily",
                    retrieved_at=datetime.now(UTC).isoformat(),
                    summary=summary,
                )
            )
        return sources


class NullResearchGateway(ResearchGateway):
    def fetch_sources(self, destination: dict[str, Any]) -> list[SourceReference]:
        return []


@lru_cache(maxsize=1)
def get_research_gateway() -> ResearchGateway:
    return TavilyResearchGateway() if settings.tavily_api_key else NullResearchGateway()


# Backwards-compatible function used by older call sites.
def fetch_research_sources(destination: dict[str, Any]) -> list[SourceReference]:
    return get_research_gateway().fetch_sources(destination)
