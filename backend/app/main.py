# app/main.py
import os
from contextlib import asynccontextmanager
from celery import Celery
from fastapi import FastAPI, WebSocket, Request, status, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from app.core.sentry import init_sentry
from app.core.logging import setup_logging
from app.api.v1 import router as v1_router
from app.admin.routes import router as admin_router
from app.core.database import mongodb
from app.core.redis_client import init_redis, close_redis, get_redis
from app.core.config import settings
from app.core.rate_limit import limiter, setup_rate_limit
from app.core.websocket import manager

# Initialize structured logging
setup_logging()

# Initialize Sentry error tracking
init_sentry()
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await mongodb.connect()
    await init_redis()
    # Create indexes and ensure source exists (idempotent)
    db = mongodb.get_db()
    await db.articles.create_index("source_url", unique=True)
    await db.articles.create_index("published_at")
    await db.articles.create_index([("category", 1), ("published_at", -1)])
    await db.articles.create_index([("city_tags", 1), ("published_at", -1)])
    await db.articles.create_index("trending_score")
    await db.articles.create_index([("is_breaking", 1), ("published_at", -1)])
    await db.articles.create_index([("title_en", "text"), ("title_ur", "text")])
    await db.sources.create_index("name", unique=True)
    yield
    # Shutdown
    await mongodb.close()
    await close_redis()


app = FastAPI(
    title="LocalLens API",
    description="Hyperlocal Pakistani News Aggregator",
    version="1.0",
    lifespan=lifespan,
)

@app.exception_handler(HTTPException)
async def auth_exception_handler(request: Request, exc: HTTPException):
    if exc.status_code == status.HTTP_401_UNAUTHORIZED:
        return RedirectResponse(url="/admin/login")
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

setup_rate_limit(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.environment == "development" else ["https://locallens.pk"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(v1_router)
app.include_router(admin_router)


@app.websocket("/ws/live")
async def websocket_live(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except Exception:
        manager.disconnect(websocket)


@app.get("/health")
async def health():
    # Check database
    db_ok = False
    try:
        await mongodb.get_db().command("ping")
        db_ok = True
    except Exception:
        pass

    # Check Redis
    redis_ok = False
    try:
        rc = get_redis()
        if rc:
            await rc.ping()
            redis_ok = True
    except Exception:
        pass

    # Check Celery worker queue depth
    celery_app = Celery(broker=os.getenv("REDIS_URL", "redis://localhost:6379/0"))
    inspect = celery_app.control.inspect()
    queue_depth = 0
    try:
        stats = inspect.stats()
        if stats:
            # approximate pending tasks (not exact, but gives indication)
            active = inspect.active()
            reserved = inspect.reserved()
            queue_depth = sum(len(v) for v in (active or {}).values()) + sum(len(v) for v in (reserved or {}).values())
    except Exception:
        queue_depth = -1

    return {
        "status": "ok" if db_ok and redis_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "redis": "connected" if redis_ok else "disconnected",
        "celery_queue_depth": queue_depth,
        "environment": os.getenv("ENVIRONMENT", "development")
    }