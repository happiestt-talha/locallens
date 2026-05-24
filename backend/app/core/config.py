# app/core/config.py
from pydantic_settings import BaseSettings
from pydantic import ConfigDict


class Settings(BaseSettings):
    mongodb_uri: str = "mongodb://localhost:27017/locallens"
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/0"
    celery_result_backend: str = "redis://localhost:6379/0"
    environment: str = "development"
    groq_api_key: str = ""
    translate_provider: str = "google"

    model_config = ConfigDict(env_file=".env", extra="ignore")


settings = Settings()