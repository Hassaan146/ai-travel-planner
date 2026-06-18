"""Application configuration.

Single source of truth for environment-driven settings. Nothing here ever holds a
real secret value at rest — defaults are safe placeholders, real values arrive from
the environment (see `env/` and `.env.example`).
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # --- Runtime ---
    app_env: str = "development"
    frontend_origin: str = "http://localhost:3000"
    # Comma-separated list of additional allowed origins (production domains).
    extra_allowed_origins: str = ""

    # --- Supabase (optional; falls back to in-memory persistence when unset) ---
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None

    # --- Research (Tavily) ---
    tavily_api_key: str | None = None

    # --- Email (Resend) ---
    resend_api_key: str | None = None
    email_from: str = "AI Travel Planner <onboarding@resend.dev>"

    # --- AI synthesis (Anthropic Claude) ---
    # `ai_model_provider_key` kept for backwards compatibility with the original
    # blueprint/env naming; `anthropic_api_key` is preferred.
    anthropic_api_key: str | None = None
    ai_model_provider_key: str | None = None
    ai_model: str = "claude-haiku-4-5-20251001"
    ai_max_tokens: int = 600
    # Per-request hard ceiling on synthesis calls — cost protection (security doc, AI rules).
    ai_max_calls_per_request: int = 8

    # --- Rate limiting (security doc §2) ---
    rate_limit_default: str = "60/minute"
    rate_limit_ai: str = "10/minute"
    rate_limit_enabled: bool = True

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # ---- Derived helpers (Information Expert) ----

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() in {"production", "prod"}

    @property
    def llm_api_key(self) -> str | None:
        """Prefer the explicit Anthropic key, fall back to the legacy generic name."""
        return self.anthropic_api_key or self.ai_model_provider_key

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_role_key)

    @property
    def allowed_origins(self) -> list[str]:
        origins = [self.frontend_origin]
        origins.extend(o.strip() for o in self.extra_allowed_origins.split(",") if o.strip())
        # De-duplicate, preserve order.
        return list(dict.fromkeys(origins))


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
