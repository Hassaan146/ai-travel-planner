from datetime import UTC, datetime

import httpx

from app.core.config import settings
from app.models.travel import SourceReference


def fetch_research_sources(destination: dict) -> list[SourceReference]:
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
    except Exception:
        return []

    sources: list[SourceReference] = []
    for result in data.get("results", [])[:3]:
        sources.append(
            SourceReference(
                title=result.get("title") or "Tavily travel source",
                url=result.get("url") or "https://www.tavily.com",
                source_type="tavily",
                retrieved_at=datetime.now(UTC).isoformat(),
                summary=(result.get("content") or "Live research source retrieved by Tavily.")[:500],
            )
        )
    return sources

