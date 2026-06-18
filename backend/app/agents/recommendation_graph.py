"""LangGraph recommendation pipeline (blueprint §9).

Compiles a ``StateGraph`` once at import time. ``run_recommendation_graph`` is the only
public entry point — the caller provides a ``TravelRepository`` (never persisted here).

Node sequence (blueprint §9):
  intake_normalizer → destination_filter → visa_feasibility → research_enrichment
  → scoring → tradeoff → final_recommendation
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from langgraph.graph import END, START, StateGraph

from app.agents.nodes import (
    DestinationFilterNode,
    FinalRecommendationNode,
    IntakeNormalizerNode,
    ResearchEnrichmentNode,
    ScoringNode,
    TradeoffNode,
    VisaFeasibilityNode,
)
from app.agents.state import GraphState
from app.core.logging import get_logger
from app.domain.interfaces import TravelRepository
from app.models.travel import RecommendationResponse, TravelRequestRead

logger = get_logger("app.agents.graph")

# ---------------------------------------------------------------------------
# Instantiate nodes
# ---------------------------------------------------------------------------

_intake = IntakeNormalizerNode()
_filter = DestinationFilterNode()
_visa = VisaFeasibilityNode()
_research = ResearchEnrichmentNode()
_scoring = ScoringNode()
_tradeoff = TradeoffNode()
_final = FinalRecommendationNode()

# ---------------------------------------------------------------------------
# Build & compile the graph ONCE at module import
# ---------------------------------------------------------------------------

_builder = StateGraph(GraphState)

_builder.add_node("intake_normalizer", _intake)
_builder.add_node("destination_filter", _filter)
_builder.add_node("visa_feasibility", _visa)
_builder.add_node("research_enrichment", _research)
_builder.add_node("scoring", _scoring)
_builder.add_node("tradeoff", _tradeoff)
_builder.add_node("final_recommendation", _final)

_builder.add_edge(START, "intake_normalizer")
_builder.add_edge("intake_normalizer", "destination_filter")
_builder.add_edge("destination_filter", "visa_feasibility")
_builder.add_edge("visa_feasibility", "research_enrichment")
_builder.add_edge("research_enrichment", "scoring")
_builder.add_edge("scoring", "tradeoff")
_builder.add_edge("tradeoff", "final_recommendation")
_builder.add_edge("final_recommendation", END)

_graph = _builder.compile()

# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------


def run_recommendation_graph(
    request: TravelRequestRead,
    repo: TravelRepository,
) -> RecommendationResponse:
    """Invoke the LangGraph pipeline and return a fully-populated RecommendationResponse.

    This function does NOT persist anything — the caller is responsible for persistence.
    """
    initial_state: dict[str, Any] = {
        "request": request,
        "_repo": repo,  # injected so destination_filter can call repo.list_destinations()
        "warnings": [],
    }

    final_state: GraphState = _graph.invoke(initial_state)  # type: ignore[assignment]

    packages = final_state.get("packages", [])
    tradeoff_questions = final_state.get("tradeoff_questions", [])
    warnings: list[str] = final_state.get("warnings", [])
    data_origin = final_state.get("data_origin", "seed")

    if not packages:
        warnings.append("No recommendation packages could be generated. Check input constraints.")

    return RecommendationResponse(
        request=request,
        packages=packages,
        tradeoff_questions=tradeoff_questions,
        warnings=warnings,
        data_origin=data_origin,  # type: ignore[arg-type]
        generated_at=datetime.now(UTC).isoformat(),
    )
