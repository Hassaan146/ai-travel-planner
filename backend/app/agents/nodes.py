"""LangGraph node implementations (blueprint §9 — 7 nodes).

Each node is a Template Method subclass of ``GraphNode``. The ``__call__`` wrapper catches
all exceptions so the pipeline degrades gracefully: a failing node appends a warning and
returns only ``{"warnings": [...]}`` so the add-reducer accumulates it and downstream nodes
continue with whatever state they already have.

Nodes only return the state keys they own (single-writer per field).
"""

from __future__ import annotations

import abc
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from app.agents.gcf import build_gcf_context
from app.agents.state import GraphState
from app.core.config import settings
from app.core.logging import get_logger
from app.models.travel import (
    DestinationCandidate,
    RecommendationPackage,
    ScoreBreakdown,
    SourceReference,
    TradeoffQuestion,
)
from app.services.ai_service import get_llm_client
from app.services.pricing import cost_breakdown_usd, exchange_rate, to_local
from app.services.research_service import get_research_gateway
from app.services.scoring.strategies import flexed_budget_cap, get_scoring_strategy
from app.services.visa_service import assess_visa

logger = get_logger("app.agents.nodes")


# ---------------------------------------------------------------------------
# Template-Method base
# ---------------------------------------------------------------------------


class GraphNode(abc.ABC):
    """Abstract base implementing graceful-degradation wrapper (Template Method)."""

    name: str = "unknown"

    @abc.abstractmethod
    def run(self, state: GraphState) -> dict[str, Any]:
        """Implement node logic; return only the state keys this node owns."""

    def __call__(self, state: GraphState) -> dict[str, Any]:
        try:
            return self.run(state)
        except Exception as exc:  # noqa: BLE001
            logger.warning("Node %s failed: %s", self.name, exc, exc_info=True)
            warnings = state.get("warnings", [])
            warnings = warnings + [f"Node '{self.name}' encountered an error: {exc}"]
            return {"warnings": [f"Node '{self.name}' encountered an error: {exc}"]}


# ---------------------------------------------------------------------------
# Node 1 — intake_normalizer
# ---------------------------------------------------------------------------


class IntakeNormalizerNode(GraphNode):
    """Validate & normalise the request; build GCF; fill default priority_weights."""

    name = "intake_normalizer"

    def run(self, state: GraphState) -> dict[str, Any]:
        request = state["request"]
        gcf = build_gcf_context(request)
        result: dict[str, Any] = {"gcf": gcf}
        warnings: list[str] = []

        # Derive sensible default weights when none supplied.
        weights = dict(request.priority_weights)
        if not weights:
            weights = {
                "security": 0.25,
                "budget_fit": 0.20,
                "visa_ease": 0.15,
                "hotel_availability": 0.10,
                "flight_affordability": 0.10,
                "hospitality": 0.08,
                "scenery_match": 0.06,
                "review_quality": 0.03,
                "weather_fit": 0.02,
                "return_ticket_feasibility": 0.005,
                "low_discrimination_risk": 0.005,
            }
            # Mutate the request in state (it's a Pydantic model — create a copy).
            request = request.model_copy(update={"priority_weights": weights})
            result["request"] = request
            warnings.append("No priority_weights supplied; using security/budget/visa defaults.")

        if not request.preferred_continents:
            warnings.append("No preferred continents specified; all continents considered.")
        if not request.interests:
            warnings.append("No interests specified; matching on budget and safety only.")

        if warnings:
            result["warnings"] = warnings
        return result


# ---------------------------------------------------------------------------
# Node 2 — destination_filter
# ---------------------------------------------------------------------------


class DestinationFilterNode(GraphNode):
    """Filter destinations by continent + flexed budget + interests."""

    name = "destination_filter"

    def run(self, state: GraphState) -> dict[str, Any]:
        request = state["request"]
        # Repo is injected into state under a private key by run_recommendation_graph.
        repo = state.get("_repo")  # type: ignore[typeddict-item]
        destinations: list[dict[str, Any]] = repo.list_destinations() if repo else []

        selected_continents = {c.lower() for c in request.preferred_continents}
        selected_interests = {i.lower() for i in request.interests}
        budget_cap = flexed_budget_cap(request.budget_max, request.budget_flexibility.value)

        filtered: list[dict[str, Any]] = []
        for dest in destinations:
            continent_ok = (not selected_continents) or dest["continent"].lower() in selected_continents
            budget_ok = dest["estimated_budget_min"] <= budget_cap
            interest_ok = (not selected_interests) or bool(
                selected_interests.intersection({t.lower() for t in dest["tags"]})
            )
            if continent_ok and budget_ok and interest_ok:
                filtered.append(dest)

        warnings: list[str] = []
        if not filtered:
            filtered = destinations
            warnings.append(
                "No destination matched all constraints (continent/budget/interests). "
                "Falling back to full catalogue."
            )

        # Schema-validate each candidate to prove shape correctness (blueprint §11).
        # Pass .model_dump() downstream so scoring/visa/pricing keep working unchanged.
        validated: list[dict[str, Any]] = []
        for dest in filtered:
            try:
                validated.append(DestinationCandidate.model_validate(dest).model_dump())
            except Exception as exc:  # noqa: BLE001
                warnings.append(f"Destination '{dest.get('id', '?')}' failed schema validation: {exc}")
                validated.append(dest)  # graceful fallback — keep raw dict
        filtered = validated

        result: dict[str, Any] = {"candidates": filtered}
        if warnings:
            result["warnings"] = warnings
        return result


# ---------------------------------------------------------------------------
# Node 3 — visa_feasibility
# ---------------------------------------------------------------------------


class VisaFeasibilityNode(GraphNode):
    """Assess visa feasibility for every candidate destination."""

    name = "visa_feasibility"

    def run(self, state: GraphState) -> dict[str, Any]:
        request = state["request"]
        candidates = state.get("candidates", [])
        passport = request.passport_country

        visa_map: dict[str, dict[str, Any]] = {}
        for dest in candidates:
            visa_map[dest["id"]] = assess_visa(passport, dest)

        return {"visa": visa_map}


# ---------------------------------------------------------------------------
# Node 4 — research_enrichment
# ---------------------------------------------------------------------------


class ResearchEnrichmentNode(GraphNode):
    """Fetch live Tavily sources for the top candidates (bounded by ai_max_calls_per_request)."""

    name = "research_enrichment"

    def run(self, state: GraphState) -> dict[str, Any]:
        candidates = state.get("candidates", [])
        visa_map = state.get("visa", {})
        limit = settings.ai_max_calls_per_request

        # Rank candidates quickly by baseline visa ease to pick top ones for research.
        ranked = sorted(
            candidates,
            key=lambda d: visa_map.get(d["id"], {}).get("visa_ease_score", d["baseline_visa_ease_score"]),
            reverse=True,
        )
        top = ranked[:limit]

        gateway = get_research_gateway()
        research: dict[str, list[SourceReference]] = {}
        for dest in top:
            sources = gateway.fetch_sources(dest)
            research[dest["id"]] = sources

        return {"research": research}


# ---------------------------------------------------------------------------
# Node 5 — scoring
# ---------------------------------------------------------------------------


class ScoringNode(GraphNode):
    """Score, sort, and assemble up to 6 RecommendationPackage objects."""

    name = "scoring"

    def run(self, state: GraphState) -> dict[str, Any]:
        request = state["request"]
        candidates = state.get("candidates", [])
        visa_map = state.get("visa", {})
        research_map = state.get("research", {})
        weights = request.priority_weights

        strategy = get_scoring_strategy()
        fx_rate = exchange_rate(request.local_currency)

        any_live_sources = False
        packages: list[RecommendationPackage] = []

        for dest in candidates:
            dest_id = dest["id"]

            # Visa
            visa_info = visa_map.get(dest_id, {})
            visa_ease_score = visa_info.get("visa_ease_score", dest["baseline_visa_ease_score"])
            visa_feasibility = visa_info.get("feasibility", "uncertain")
            visa_notes = visa_info.get("note", "")

            # Score
            score_bd = strategy.score(request, dest, visa_ease_score)
            total_score = strategy.total(score_bd, weights)

            # Sources
            live_sources = research_map.get(dest_id, [])
            seed_source = SourceReference(
                title="Destination seed profile",
                url=f"seed://destinations/{dest_id}",
                source_type="seed",
                retrieved_at=datetime.now(UTC).isoformat(),
                summary=dest.get("notes", ""),
            )
            sources = [seed_source] + live_sources
            has_live = bool(live_sources)
            if has_live:
                any_live_sources = True

            # Budget stretch
            budget_cap = flexed_budget_cap(request.budget_max, request.budget_flexibility.value)
            requires_stretch = dest["estimated_budget_max"] > request.budget_max
            if dest["estimated_budget_max"] > request.budget_max and request.budget_max > 0:
                overage_pct = round(
                    (dest["estimated_budget_max"] - request.budget_max) / request.budget_max * 100
                )
            else:
                overage_pct = 0

            # Confidence (blueprint §17)
            if has_live and visa_info.get("confident", False):
                confidence_level = "high"
            elif request.passport_country:
                confidence_level = "medium"
            else:
                confidence_level = "low"

            # Freshness wording
            if has_live:
                freshness = "Live research sources retrieved; verify prices before booking."
            else:
                freshness = "Estimated from seed baseline data; verify live prices before booking."

            # Cost breakdown
            usd_breakdown = cost_breakdown_usd(dest)
            local_breakdown = {k: to_local(v, fx_rate) for k, v in usd_breakdown.items()}

            # Deterministic why_it_matches & main_tradeoff (AI may override in node 7)
            why = self._why_it_matches(request, dest, score_bd)
            tradeoff = self._main_tradeoff(score_bd)

            pkg = RecommendationPackage(
                request_id=request.id,
                destination_id=dest_id,
                destination_name=dest["city_or_region"],
                country=dest["country"],
                continent=dest["continent"],
                package_type="Best match",  # will be labeled in node 6
                estimated_budget_min=dest["estimated_budget_min"],
                estimated_budget_max=dest["estimated_budget_max"],
                local_currency=request.local_currency.upper(),
                local_budget_min=to_local(dest["estimated_budget_min"], fx_rate),
                local_budget_max=to_local(dest["estimated_budget_max"], fx_rate),
                cost_breakdown_usd=usd_breakdown,
                cost_breakdown_local=local_breakdown,
                best_months=dest["best_months"],
                total_score=total_score,
                score_breakdown=score_bd,
                why_it_matches=why,
                main_tradeoff=tradeoff,
                confidence_level=confidence_level,
                sources=sources,
                visa_feasibility=visa_feasibility,
                visa_notes=visa_notes,
                data_origin="live" if has_live else "seed",
                source_count=len(sources),
                freshness=freshness,
                requires_budget_stretch=requires_stretch,
                budget_overage_pct=overage_pct,
                ai_generated=False,
            )
            packages.append(pkg)

        # Sort and keep top 6
        packages.sort(key=lambda p: p.total_score, reverse=True)
        packages = packages[:6]

        data_origin: str = "seed"
        if any_live_sources:
            has_seed_only = any(p.data_origin == "seed" for p in packages)
            data_origin = "mixed" if has_seed_only else "live"

        return {"packages": packages, "data_origin": data_origin}

    # --- deterministic helpers ---

    def _why_it_matches(self, request: Any, dest: dict, scores: ScoreBreakdown) -> str:
        interests = ", ".join(request.interests[:3]) or "your selected preferences"
        return (
            f"{dest['city_or_region']} likely matches {interests} with an estimated "
            f"{scores.scenery_match}% scenery fit and {scores.budget_fit}% budget fit. "
            "Verify visa and live prices before booking."
        )

    def _main_tradeoff(self, scores: ScoreBreakdown) -> str:
        data = scores.model_dump()
        weakest = min(data, key=data.get)
        labels = {
            "flight_affordability": "Flights may be less affordable than the destination itself.",
            "visa_ease": "Visa or entry requirements need extra verification.",
            "budget_fit": "This option may require a budget stretch.",
            "security": "Security confidence is lower than stronger alternatives.",
            "low_discrimination_risk": "User experience risk needs more review before booking.",
        }
        return labels.get(weakest, f"Weakest area is estimated {weakest.replace('_', ' ')}.")


# ---------------------------------------------------------------------------
# Node 6 — tradeoff
# ---------------------------------------------------------------------------


class TradeoffNode(GraphNode):
    """Label package types and generate tradeoff clarification questions."""

    name = "tradeoff"

    def run(self, state: GraphState) -> dict[str, Any]:
        packages = state.get("packages", [])
        packages = self._label_package_types(packages)
        questions = self._build_questions(packages)
        return {"packages": packages, "tradeoff_questions": questions}

    def _label_package_types(self, packages: list[RecommendationPackage]) -> list[RecommendationPackage]:
        if not packages:
            return packages
        # Default for all
        for p in packages:
            p.package_type = "Best match"

        packages[0].package_type = "Best balanced option"

        safest = max(packages, key=lambda p: p.score_breakdown.security)
        safest.package_type = "Safest option"

        cheapest = max(packages, key=lambda p: p.score_breakdown.budget_fit)
        cheapest.package_type = "Best budget option"

        scenic = max(packages, key=lambda p: p.score_breakdown.scenery_match)
        scenic.package_type = "Best scenic option"

        visa_best = max(packages, key=lambda p: p.score_breakdown.visa_ease)
        visa_best.package_type = "Best low-friction visa option"

        # Always keep first as "Best balanced option" (can override above)
        packages[0].package_type = "Best balanced option"
        return packages

    def _build_questions(self, packages: list[RecommendationPackage]) -> list[TradeoffQuestion]:
        if not packages:
            return []
        return [
            TradeoffQuestion(
                id=f"tradeoff-{uuid4()}",
                question="Can you stretch the budget by 10-15% for a safer or more comfortable option?",
                improves="security and hotel availability",
                cost="higher estimated trip spend",
            ),
            TradeoffQuestion(
                id=f"tradeoff-{uuid4()}",
                question="Would you accept a longer flight if the destination better matches your interests?",
                improves="scenery, culture, and category fit",
                cost="more travel time",
            ),
            TradeoffQuestion(
                id=f"tradeoff-{uuid4()}",
                question="Should visa ease outrank scenery if two options are close?",
                improves="execution certainty",
                cost="possibly less dramatic destination experience",
            ),
        ]


# ---------------------------------------------------------------------------
# Node 7 — final_recommendation (optional AI synthesis)
# ---------------------------------------------------------------------------


class FinalRecommendationNode(GraphNode):
    """Optionally enrich why_it_matches with an LLM summary (degrades gracefully)."""

    name = "final_recommendation"

    _MAX_WHY_LEN = 400

    def run(self, state: GraphState) -> dict[str, Any]:
        packages = state.get("packages", [])
        llm = get_llm_client()

        if not llm.available or not packages:
            return {"packages": packages}

        limit = min(settings.ai_max_calls_per_request, len(packages))
        for pkg in packages[:limit]:
            enriched = self._synthesise(llm, pkg, state)
            if enriched:
                pkg.why_it_matches = enriched
                pkg.ai_generated = True

        return {"packages": packages}

    def _synthesise(self, llm: Any, pkg: RecommendationPackage, state: GraphState) -> str | None:
        request = state["request"]
        gcf = state.get("gcf", {})

        # Build a safe prompt — never expose raw user secrets or unvalidated third-party text.
        source_summaries = "; ".join(
            s.summary[:200] for s in pkg.sources if s.source_type == "tavily"
        )[:600]

        system = (
            "You are a concise travel recommendation assistant. "
            "Reply with exactly 1-2 sentences explaining why this destination suits the traveller. "
            "Be honest about uncertainty. Do not mention prices or visa rules in absolute terms."
        )
        prompt = (
            f"Destination: {pkg.destination_name}, {pkg.country}\n"
            f"Traveller interests: {', '.join(request.interests) or 'not specified'}\n"
            f"Passport: {request.passport_country}\n"
            f"Budget tier: {pkg.estimated_budget_min}-{pkg.estimated_budget_max} USD\n"
            f"Total score: {pkg.total_score}/100\n"
            f"Visa feasibility: {pkg.visa_feasibility}\n"
        )
        if source_summaries:
            prompt += f"Live research snippets: {source_summaries}\n"

        try:
            result = llm.complete(system=system, prompt=prompt, max_tokens=120)
        except Exception:
            return None

        if not result:
            return None

        # Validate & cap length before storing.
        cleaned = result.strip()
        if len(cleaned) > self._MAX_WHY_LEN:
            cleaned = cleaned[: self._MAX_WHY_LEN].rsplit(" ", 1)[0] + "…"
        return cleaned if cleaned else None
