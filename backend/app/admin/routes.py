from fastapi import APIRouter, Depends, Request, Form, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from motor.motor_asyncio import AsyncIOMotorDatabase
from ..core.database import get_database
from .auth import authenticate_user, create_access_token, get_current_user
from bson import ObjectId
import os
from datetime import datetime, timedelta

router = APIRouter(prefix="/admin", tags=["admin"])
templates = Jinja2Templates(directory="app/templates")

# Login page
@router.get("/login", response_class=HTMLResponse)
async def login_page(request: Request):
    return templates.TemplateResponse("login.html", {"request": request})

@router.post("/login")
async def login(request: Request, username: str = Form(...), password: str = Form(...)):
    user = authenticate_user(username, password)
    if not user:
        return templates.TemplateResponse("login.html", {"request": request, "error": "Invalid credentials"})
    token = create_access_token(data={"sub": user["username"]})
    response = RedirectResponse(url="/admin/sources", status_code=303)
    response.set_cookie(key="access_token", value=f"Bearer {token}", httponly=True)
    return response

# Protected routes
@router.get("/sources", response_class=HTMLResponse)
async def admin_sources(
    request: Request,
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    sources = await db.sources.find().to_list(100)
    for s in sources:
        s["_id"] = str(s["_id"])
    return templates.TemplateResponse(
        "sources.html",
        {
            "request": request,
            "sources": sources,
            "utcnow": datetime.utcnow,
            "timedelta": timedelta
        }
    )

@router.post("/sources/add")
async def add_source(
    request: Request,
    name: str = Form(...),
    base_url: str = Form(...),
    feed_url: str = Form(...),
    language: str = Form(...),
    scrape_interval_min: int = Form(30),
    scraper_class: str = Form(""),  # optional
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    source_doc = {
        "name": name,
        "base_url": base_url,
        "feed_url": feed_url,
        "language": language,
        "scrape_interval_min": scrape_interval_min,
        "scraper_class": scraper_class if scraper_class else None,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "error_count": 0,
        "articles_today": 0,
    }
    await db.sources.insert_one(source_doc)
    return RedirectResponse(url="/admin/sources", status_code=303)

@router.post("/sources/{source_id}/toggle")
async def toggle_source(
    source_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    source = await db.sources.find_one({"_id": ObjectId(source_id)})
    if source:
        new_status = not source.get("is_active", True)
        await db.sources.update_one({"_id": ObjectId(source_id)}, {"$set": {"is_active": new_status}})
    return RedirectResponse(url="/admin/sources", status_code=303)

@router.post("/sources/{source_id}/update_interval")
async def update_interval(
    source_id: str,
    interval_min: int = Form(...),
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    await db.sources.update_one(
        {"_id": ObjectId(source_id)},
        {"$set": {"scrape_interval_min": interval_min}}
    )
    return RedirectResponse(url="/admin/sources", status_code=303)

@router.post("/sources/{source_id}/scrape_now")
async def scrape_now(
    source_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    from app.workers.scrape_task import scrape_source_by_id
    scrape_source_by_id.delay(source_id)
    return RedirectResponse(url="/admin/sources", status_code=303)

@router.post("/sources/{source_id}/reset_cooldown")
async def reset_cooldown(
    source_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    await db.sources.update_one(
        {"_id": ObjectId(source_id)},
        {"$set": {
            "cooldown_until": None,
            "error_count": 0,
            "is_active": True
        }}
    )
    return RedirectResponse(url="/admin/sources", status_code=303)

@router.get("/logs", response_class=HTMLResponse)
async def admin_logs(
    request: Request,
    db: AsyncIOMotorDatabase = Depends(get_database),
    _=Depends(get_current_user)
):
    logs = await db.scrape_logs.find().sort("started_at", -1).limit(50).to_list(50)
    for log in logs:
        log["_id"] = str(log["_id"])
        log["source_id"] = str(log["source_id"])
    return templates.TemplateResponse("logs.html", {"request": request, "logs": logs})
