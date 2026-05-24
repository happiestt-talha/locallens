from fastapi import APIRouter, Request
from app.core.rate_limit import limiter

router = APIRouter()

SUPPORTED_CITIES = ["Lahore", "Karachi", "Islamabad", "Peshawar", "Quetta", "Rawalpindi"]


@router.get("/cities")
@limiter.limit("100/minute")
async def get_cities(request: Request):
    return {"success": True, "data": SUPPORTED_CITIES}