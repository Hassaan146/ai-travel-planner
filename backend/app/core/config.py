from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    frontend_origin: str = "http://localhost:3000"
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None
    tavily_api_key: str | None = None
    resend_api_key: str | None = None
    email_from: str = "AI Travel Planner <onboarding@resend.dev>"
    ai_model_provider_key: str | None = None

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()

