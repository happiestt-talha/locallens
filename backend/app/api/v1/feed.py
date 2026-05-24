# app/api/v1/feed.py
from typing import Optional
import json
from fastapi import APIRouter, Depends, Query, HTTPException, Request
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.rate_limit import limiter
from app.core.redis_client import get_redis
from app.core.serializers import default_serializer

router = APIRouter()


@router.get("/feed")
@limiter.limit("100/minute")
async def get_feed(
    request: Request,
    city: Optional[str] = Query(None, description="Filter by city tag"),
    category: Optional[str] = Query(None, description="Filter by category"),
    lang: str = Query("en", description="Language: en or ur"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    # Check cache first
    cache_key = f"feed:{city or 'all'}:{category or 'all'}:{lang}:{page}:{limit}"
    rc = get_redis()
    cached = None
    if rc:
        cached = await rc.get(cache_key)
    if cached:
        return json.loads(cached)
    query = {}
    if city:
        query["city_tags"] = {"$in": [city, "national"]}
    if category and category != "all":
        query["category"] = category

    # Sort by published_at descending
    cursor = db.articles.find(query).sort("published_at", -1).skip((page - 1) * limit).limit(limit)
    articles = await cursor.to_list(length=limit)
    total = await db.articles.count_documents(query)

    # Map language fields: if requested language is 'ur' but field null, fallback to 'en'
    for art in articles:
        art["_id"] = str(art["_id"])
        art["source_id"] = str(art["source_id"])
        if lang == "ur":
            art["title"] = art.get("title_ur") or art["title_en"]
            art["body"] = art.get("body_ur") or art["body_en"]
            art["summary"] = art.get("summary_ur") or art.get("summary_en")
        else:
            art["title"] = art["title_en"]
            art["body"] = art["body_en"]
            art["summary"] = art.get("summary_en")
        # remove bilingual fields from response for brevity
        for f in ["title_en", "title_ur", "body_en", "body_ur", "summary_en", "summary_ur"]:
            art.pop(f, None)

    response = {
        "success": True,
        "data": articles,
        "meta": {"page": page, "limit": limit, "total": total, "has_next": total > page * limit},
    }
    # Cache the response for 5 minutes (skip caching if Redis unavailable)
    if rc:
        await rc.setex(cache_key, 300, json.dumps(response, default=default_serializer))
    return response