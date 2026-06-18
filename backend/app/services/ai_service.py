"""LLM synthesis layer (GoF: Adapter + Null Object; GRASP: Protected Variations).

Wraps Groq's OpenAI-compatible chat completions API behind the `LLMClient` interface.
Talks HTTP directly via httpx (already a dependency) to avoid SDK drift and keep the
dependency surface small (security doc §10). When no key is configured, `NullLLMClient`
is returned so every caller degrades gracefully to deterministic copy.

Security posture (security doc, AI/LLM rules + blueprint §16):
- API key is server-side only.
- `max_tokens` is always bounded (cost-attack protection).
- Retrieved/third-party text must be sanitized by the caller before it reaches `complete`.
- Output is returned as plain text; callers validate before persisting/rendering.
"""

from __future__ import annotations

from functools import lru_cache

import httpx

from app.core.config import settings
from app.core.logging import get_logger
from app.domain.interfaces import LLMClient

logger = get_logger("app.ai")

_GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"


class NullLLMClient(LLMClient):
    """Used when no provider key is set. Always signals callers to use fallbacks."""

    @property
    def available(self) -> bool:
        return False

    def complete(self, *, system: str, prompt: str, max_tokens: int | None = None) -> str | None:
        return None


class GroqLLMClient(LLMClient):
    def __init__(self, api_key: str, model: str, default_max_tokens: int) -> None:
        self._api_key = api_key
        self._model = model
        self._default_max_tokens = default_max_tokens

    @property
    def available(self) -> bool:
        return True

    def complete(self, *, system: str, prompt: str, max_tokens: int | None = None) -> str | None:
        capped = min(max_tokens or self._default_max_tokens, self._default_max_tokens)
        try:
            with httpx.Client(timeout=20) as client:
                response = client.post(
                    _GROQ_URL,
                    headers={
                        "Authorization": f"Bearer {self._api_key}",
                        "content-type": "application/json",
                    },
                    json={
                        "model": self._model,
                        "max_tokens": capped,
                        "messages": [
                            {"role": "system", "content": system},
                            {"role": "user", "content": prompt},
                        ],
                    },
                )
                response.raise_for_status()
                data = response.json()
        except Exception as exc:  # graceful degradation — never break the request
            logger.warning("LLM synthesis failed (%s); using deterministic fallback", type(exc).__name__)
            return None

        text = data["choices"][0]["message"]["content"].strip()
        return text or None


@lru_cache(maxsize=1)
def get_llm_client() -> LLMClient:
    if settings.llm_api_key:
        logger.info("AI synthesis: Groq (%s)", settings.ai_model)
        return GroqLLMClient(settings.llm_api_key, settings.ai_model, settings.ai_max_tokens)
    logger.info("AI synthesis: disabled (deterministic fallback)")
    return NullLLMClient()
