# app/core/redis_client.py
import redis.asyncio as redis
from .config import settings

# private module-level client to avoid other modules capturing a None at import time
_redis_client: redis.Redis | None = None


async def init_redis() -> None:
    global _redis_client
    _redis_client = await redis.from_url(settings.redis_url, decode_responses=True)


def get_redis() -> redis.Redis | None:
    """Return the active Redis client or None if not initialized."""
    return _redis_client


async def close_redis() -> None:
    if _redis_client:
        await _redis_client.close()