"""Typed LangGraph state (blueprint §9 Graph State + §10 GCF compaction).

Only compact, typed facts flow between nodes — never prose transcripts. `warnings`
accumulates across nodes via an `add` reducer; everything else is overwritten by the
producing node (single-writer per field => predictable merges).
"""

from __future__ import annotations

import operator
from typing import Annotated, Any, TypedDict

from app.models.travel import (
    RecommendationPackage,
    SourceReference,
    TradeoffQuestion,
    TravelRequestRead,
)


class GraphState(TypedDict, total=False):
    # Inputs
    request: TravelRequestRead
    gcf: dict[str, Any]

    # Injected repository handle (LastValue channel). Declared here so LangGraph keeps it
    # in state across nodes; destination_filter reads it to load the catalogue.
    _repo: Any

    # Node 2 -> filtered destination dicts (seed rows)
    candidates: list[dict[str, Any]]

    # Node 3 -> destination_id -> visa assessment dict
    visa: dict[str, dict[str, Any]]

    # Node 4 -> destination_id -> sanitized live sources
    research: dict[str, list[SourceReference]]

    # Node 5/6/7
    packages: list[RecommendationPackage]
    tradeoff_questions: list[TradeoffQuestion]

    # Provenance / accumulation
    data_origin: str
    warnings: Annotated[list[str], operator.add]
