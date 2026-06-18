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

    # --- AI synthesis (Groq) ---
    # `groq_api_key` is the preferred key.  The old Anthropic / generic fields are
    # kept as harmless fallbacks so existing deployments are not broken.
    groq_api_key: str | None = None
    anthropic_api_key: str | None = None
    ai_model_provider_key: str | None = None
    ai_model: str = "llama-3.3-70b-versatile"
    ai_max_tokens: int = 600
    # Per-request hard ceiling on synthesis calls — cost protection (security doc, AI rules).
    ai_max_calls_per_request: int = 8

    # --- Rate limiting (security doc §2) ---
    # AI limit kept above the free daily plan quota (10/day) so the plan limit (HTTP 402
    # "Upgrade to Pro") is what users hit first, while still capping per-IP abuse.
    rate_limit_default: str = "60/minute"
    rate_limit_ai: str = "30/minute"
    rate_limit_enabled: bool = True

    # --- Auth / JWT (built-in auth, SAAS_SPEC §2) ---
    # Demo default only; MUST be overridden in production via JWT_SECRET env var.
    jwt_secret: str = "dev-insecure-change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days
    seed_demo_accounts: bool = True
    # Shared password for the seeded demo accounts (demo only).
    demo_password: str = "Demo1234!"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- Plans & billing (SAAS_SPEC §1) ---
    @property
    def plan_limits(self) -> dict[str, int]:
        """Daily recommendation-run quota per plan."""
        return {"free": 10, "pro": 200}

    @property
    def plan_prices_usd(self) -> dict[str, int]:
        """Monthly price per plan (USD). 0 for free."""
        return {"free": 0, "pro": 19}

    sponsorship_fee_usd: int = 99  # monthly B2B sponsorship fee (simulated)

    # ---- Derived helpers (Information Expert) ----

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() in {"production", "prod"}

    @property
    def llm_api_key(self) -> str | None:
        """Prefer Groq key; fall back to legacy Anthropic fields for old deployments."""
        return self.groq_api_key or self.anthropic_api_key or self.ai_model_provider_key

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
