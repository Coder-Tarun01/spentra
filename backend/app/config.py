"""Application configuration loaded from environment variables / `.env`."""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Strongly typed runtime settings for the Spentra API."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Spentra API"
    app_description: str = (
        "REST API powering the Spentra personal finance manager: users, "
        "transactions, monthly salary splitting and daily budget tracking."
    )
    app_version: str = "1.0.0"

    api_prefix: str = "/api"
    cors_origins: str = "*"

    # SQLAlchemy connection URL. PostgreSQL in production, SQLite for tests.
    database_url: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/spentra"
    sql_echo: bool = False

    # All "today"/"this month" calculations happen in this timezone.
    app_timezone: str = "Asia/Kolkata"

    # Bootstrap data -------------------------------------------------------
    default_user_name: str = "Inti Tarun Sai Kumar"
    default_user_email: str = "tarun.sai@example.com"
    default_user_salary: float = 30000.0
    seed_demo_data: bool = False

    # Budget thresholds (share of the daily limit that is considered safe)
    caution_threshold: float = 0.6
    exceeded_threshold: float = 1.0

    @property
    def cors_origin_list(self) -> list[str]:
        """Return CORS origins as a list (``*`` -> ``["*"]``)."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return a cached :class:`Settings` instance."""
    return Settings()
