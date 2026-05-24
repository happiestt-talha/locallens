from app.workers.celery_app import celery_app
from app.workers import translate_task, summarize_task, categorize_task, trending_task

__all__ = ["celery_app"]
