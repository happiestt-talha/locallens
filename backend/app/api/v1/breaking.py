from typing import Optional
from fastapi import APIRouter, Depends, Query, Request
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.rate_limit import limiter

router = APIRouter()


@router.get("/breaking")
@limiter.limit("100/minute")
async def get_breaking(
    request: Request,
    lang: str = Query("en"),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    cursor = db.articles.find({"is_breaking": True}).sort("published_at", -1).limit(5)
    articles = await cursor.to_list(length=5)
    for art in articles:
        art["_id"] = str(art["_id"])
        art["source_id"] = str(art["source_id"])
        if lang == "ur":
            art["title"] = art.get("title_ur") or art["title_en"]
        else:
            art["title"] = art["title_en"]
        art.pop("body_en", None)
        art.pop("body_ur", None)
    return {"success": True, "data": articles}