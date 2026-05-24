from fastapi import APIRouter, Depends, HTTPException, Query, Request
import json
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.rate_limit import limiter
from app.core.redis_client import get_redis
from app.core.serializers import default_serializer

router = APIRouter()


@router.get("/article/{article_id}")
@limiter.limit("100/minute")
async def get_article(
    request: Request,
    article_id: str,
    lang: str = Query("en", description="Language: en or ur"),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    # Check cache first
    cache_key = f"article:{article_id}:{lang}"
    rc = get_redis()
    cached = await rc.get(cache_key) if rc else None
    if cached:
        return json.loads(cached)
    
    if not ObjectId.is_valid(article_id):
        raise HTTPException(status_code=400, detail="Invalid article ID")

    article = await db.articles.find_one({"_id": ObjectId(article_id)})
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    # Increment view count
    await db.articles.update_one({"_id": article["_id"]}, {"$inc": {"view_count": 1}})

    article["_id"] = str(article["_id"])
    article["source_id"] = str(article["source_id"])
    if lang == "ur":
        article["title"] = article.get("title_ur") or article["title_en"]
        article["body"] = article.get("body_ur") or article["body_en"]
        article["summary"] = article.get("summary_ur") or article.get("summary_en")
    else:
        article["title"] = article["title_en"]
        article["body"] = article["body_en"]
        article["summary"] = article.get("summary_en")

    for f in ["title_en", "title_ur", "body_en", "body_ur", "summary_en", "summary_ur"]:
        article.pop(f, None)

    response = {"success": True, "data": article}
    # Cache the response for 5 minutes
    if rc:
        await rc.setex(cache_key, 300, json.dumps(response, default=default_serializer))
    return response