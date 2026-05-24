from typing import Optional
import json
from fastapi import APIRouter, Depends, Query, Request
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.redis_client import get_redis
from app.core.rate_limit import limiter
from app.core.serializers import default_serializer

router = APIRouter()


@router.get("/trending")
@limiter.limit("100/minute")
async def get_trending(
    request: Request,
    lang: str = Query("en"),
    city: Optional[str] = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    cache_key = f"trending:{lang}:{city or 'all'}"
    rc = get_redis()
    cached = await rc.get(cache_key) if rc else None
    if cached:
        return json.loads(cached)

    query = {}
    if city:
        query["city_tags"] = {"$in": [city, "national"]}
    cursor = db.articles.find(query).sort("trending_score", -1).limit(10)
    articles = await cursor.to_list(length=10)

    for art in articles:
        art["_id"] = str(art["_id"])
        art["source_id"] = str(art["source_id"])
        if lang == "ur":
            art["title"] = art.get("title_ur") or art["title_en"]
            art["summary"] = art.get("summary_ur") or art.get("summary_en")
        else:
            art["title"] = art["title_en"]
            art["summary"] = art.get("summary_en")
        for f in ["title_en", "title_ur", "body_en", "body_ur", "summary_en", "summary_ur"]:
            art.pop(f, None)

    response = {"success": True, "data": articles}
    if rc:
        await rc.setex(cache_key, 600, json.dumps(response, default=default_serializer))  # 10 min TTL
    return response