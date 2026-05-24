from fastapi import APIRouter, Depends, Request
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.rate_limit import limiter

router = APIRouter()


@router.get("/sources")
@limiter.limit("100/minute")
async def get_sources(request: Request, db: AsyncIOMotorDatabase = Depends(get_database)):
    cursor = db.sources.find({"is_active": True}, {"_id": 1, "name": 1, "base_url": 1, "language": 1})
    sources = await cursor.to_list(length=100)
    for s in sources:
        s["_id"] = str(s["_id"])
    return {"success": True, "data": sources}