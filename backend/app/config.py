from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    # Application
    APP_NAME: str = "DocAI Intelligence"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://docai:docai_secret@localhost:5432/docai_db"
    SYNC_DATABASE_URL: str = "postgresql://docai:docai_secret@localhost:5432/docai_db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # MinIO
    # MINIO_ENDPOINT is used for server-side calls (upload/download) and is the
    # internal Docker hostname. MINIO_PUBLIC_ENDPOINT is what the browser uses,
    # so presigned URLs must be signed against it (the host is part of the S3
    # signature, so it has to match what the browser actually requests).
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_PUBLIC_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin_secret"
    MINIO_BUCKET_NAME: str = "documents"
    MINIO_USE_SSL: bool = False

    # ─── AI providers (any OpenAI-compatible API) ──────────────────────────────
    # Chat / summarization / Q&A. Defaults to Groq's free tier. For fully-local
    # dev, point CHAT_BASE_URL at Ollama (http://host.docker.internal:11434/v1)
    # with CHAT_MODEL=llama3.2:1b and CHAT_API_KEY=ollama.
    CHAT_BASE_URL: str = "https://api.groq.com/openai/v1"
    CHAT_API_KEY: str = ""
    CHAT_MODEL: str = "llama-3.3-70b-versatile"

    # Embeddings. Defaults to Google Gemini's free tier via its OpenAI-compatible
    # endpoint. text-embedding-004 emits 768-dim vectors (matches the DB column).
    EMBEDDING_BASE_URL: str = "https://generativelanguage.googleapis.com/v1beta/openai/"
    EMBEDDING_API_KEY: str = ""
    EMBEDDING_MODEL: str = "gemini-embedding-001"
    # Changing the embedding model changes this => recreate the embedding column.
    EMBEDDING_DIMENSIONS: int = 768

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost"]

    # File upload limits
    MAX_FILE_SIZE_MB: int = 100
    ALLOWED_MIME_TYPES: List[str] = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/tiff",
        "image/bmp",
        "image/gif",
        "image/webp",
    ]

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = 60

    @property
    def max_file_size_bytes(self) -> int:
        return self.MAX_FILE_SIZE_MB * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
