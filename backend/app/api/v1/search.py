from typing import Optional
from fastapi import APIRouter, Depends, Query, Request
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.rate_limit import limiter

router = APIRouter()


@router.get("/search")
@limiter.limit("100/minute")
async def search_articles(
    request: Request,
    q: str = Query(..., min_length=1),
    lang: str = Query("en"),
    city: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    # Use MongoDB text search on title_en and title_ur
    # We need a text index: db.articles.create_index([("title_en", "text"), ("title_ur", "text")])
    query = {"$text": {"$search": q}}
    if city:
        query["city_tags"] = {"$in": [city, "national"]}
    if category and category != "all":
        query["category"] = category

    cursor = db.articles.find(query, {"score": {"$meta": "textScore"}}).sort(
        [("score", {"$meta": "textScore"}), ("published_at", -1)]
    ).limit(30)
    articles = await cursor.to_list(length=30)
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
    return {"success": True, "data": articles, "meta": {"query": q}}