# app/main.py
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, Request
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import router as v1_router
from app.core.database import mongodb
from app.core.redis_client import init_redis, close_redis
from app.core.config import settings
from app.core.rate_limit import limiter, setup_rate_limit
from app.core.websocket import manager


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

setup_rate_limit(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.environment == "development" else ["https://locallens.pk"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(v1_router)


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
    return {"status": "ok", "environment": settings.environment}