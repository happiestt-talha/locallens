# app/workers/celery_app.py
from celery import Celery
from app.core.config import settings
from app.core.sentry import init_sentry
from app.core.logging import setup_logging

# Initialize structured logging
setup_logging()

# Initialize Sentry error tracking
init_sentry()

celery_app = Celery(
    "locallens",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=["app.workers.scrape_task", "app.workers.translate_task", "app.workers.summarize_task", "app.workers.categorize_task", "app.workers.trending_task", "app.workers.cooldown_task"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Karachi",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,
    task_soft_time_limit=25 * 60,
    beat_schedule={
        "check-all-sources-every-minute": {
            "task": "app.workers.scrape_task.check_due_sources",
            "schedule": 60.0,  # every minute
        },
        "calculate-trending-hourly": {
            "task": "app.workers.trending_task.calculate_trending_scores",
            "schedule": 3600.0,  # every hour
        },
        "reactivate-sources-hourly": {
            "task": "app.workers.cooldown_task.reactivate_sources",
            "schedule": 3600.0,
        },
    },
)