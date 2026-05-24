from fastapi import APIRouter, Request
from app.core.rate_limit import limiter

router = APIRouter()

CATEGORIES = [
    "general", "politics", "sports", "business", "crime",
    "technology", "weather", "entertainment"
]


@router.get("/categories")
@limiter.limit("100/minute")
async def get_categories(request: Request):
    return {"success": True, "data": CATEGORIES}