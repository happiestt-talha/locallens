import asyncio
from datetime import datetime, timedelta
from bson import ObjectId
from app.workers.celery_app import celery_app
from app.scrapers.ary import ARYScraper
from app.scrapers.dawn import DawnScraper
from app.scrapers.geo import GeoScraper
from app.core.database import mongodb
from app.scrapers.generic import GenericFeedScraper
from app.core.city_tagger import detect_cities
from app.workers.translate_task import translate_article
from app.workers.summarize_task import summarize_article
from app.workers.categorize_task import categorize_article
from app.core.websocket import manager

BREAKING_KEYWORDS = ["breaking", "urgent", "عاجل", "فوری", "BREAKING", "URGENT"]

MAX_CONSECUTIVE_FAILURES = 3
COOLDOWN_MINUTES = 60

SCRAPER_MAP = {
    "DawnScraper": DawnScraper,
    "GeoScraper": GeoScraper,
    "ARYScraper": ARYScraper,
}


def is_breaking(title: str) -> bool:
    if not title:
        return False
    title_lower = title.lower()
    return any(kw.lower() in title_lower for kw in BREAKING_KEYWORDS)


@celery_app.task
def check_due_sources():
    """Runs every minute, triggers scrape for sources whose interval has passed."""
    async def _check():
        await mongodb.connect()
        db = mongodb.get_db()
        now = datetime.utcnow()
        sources = await db.sources.find({"is_active": True}).to_list(100)
        triggered = 0
        for source in sources:
            cooldown_until = source.get("cooldown_until")
            if cooldown_until and cooldown_until > now:
                continue   # skip this source until cooldown expires

            last = source.get("last_scraped_at")
            interval = source.get("scrape_interval_min", 30)
            if last is None:
                # never scraped – trigger immediately
                scrape_source_by_id.delay(str(source["_id"]))
                triggered += 1
            else:
                next_due = last + timedelta(minutes=interval)
                if now >= next_due:
                    scrape_source_by_id.delay(str(source["_id"]))
                    triggered += 1
        await mongodb.close()
        return f"Triggered {triggered} sources"
    return asyncio.run(_check())


@celery_app.task(bind=True, max_retries=3, autoretry_for=(Exception,), retry_backoff=True, retry_backoff_max=600)
def scrape_source_by_id(self, source_id: str):
    """Scrape a specific source by its MongoDB _id."""
    async def _scrape():
        await mongodb.connect()
        db = mongodb.get_db()
        source = await db.sources.find_one({"_id": ObjectId(source_id)})
        if not source:
            await mongodb.close()
            return f"Source {source_id} not found"

        # --- Logging: record start
        start_time = datetime.utcnow()

        # --- Cooldown check ---
        cooldown_until = source.get("cooldown_until")
        if cooldown_until and cooldown_until > datetime.utcnow():
            await mongodb.close()
            return f"Source {source['name']} is in cooldown until {cooldown_until}. Skipping."

        # Determine scraper
        scraper_class_name = source.get("scraper_class")
        if scraper_class_name and scraper_class_name in SCRAPER_MAP:
            scraper_class = SCRAPER_MAP[scraper_class_name]
            scraper = scraper_class()
        else:
            # Use generic scraper with feed_url
            feed_url = source.get("feed_url")
            if not feed_url:
                await mongodb.close()
                return f"No feed_url and no valid scraper_class for {source.get('name')}"
            scraper = GenericFeedScraper(feed_url=feed_url, source_name=source.get("name"))

        try:
            articles = await scraper.scrape()
        except Exception as e:
            # Increment error count
            error_count = source.get("error_count", 0) + 1
            update = {
                "$set": {
                    "error_count": error_count,
                    "last_error_at": datetime.utcnow()
                }
            }
            # If threshold reached, set cooldown and deactivate
            if error_count >= MAX_CONSECUTIVE_FAILURES:
                cooldown_until = datetime.utcnow() + timedelta(minutes=COOLDOWN_MINUTES)
                update["$set"].update({
                    "cooldown_until": cooldown_until,
                    "is_active": False
                })
                await db.sources.update_one({"_id": source["_id"]}, update)
                await mongodb.close()
                # Re-raise to trigger Celery retry
                raise Exception(f"Source {source['name']} failed {error_count} times. Cooldown until {cooldown_until}") from e
            else:
                await db.sources.update_one({"_id": source["_id"]}, update)
                await mongodb.close()
                # Log error
                await db.scrape_logs.insert_one({
                    "source_id": source["_id"],
                    "source_name": source.get("name"),
                    "started_at": start_time,
                    "duration_seconds": (datetime.utcnow() - start_time).total_seconds(),
                    "articles_found": 0,
                    "status": "error",
                    "error_message": str(e)
                })
                raise  # re-raise for Celery retry

        # --- Success: reset error counters and cooldown ---
        await db.sources.update_one(
            {"_id": source["_id"]},
            {"$set": {
                "error_count": 0,
                "cooldown_until": None,
                "last_error_at": None,
                "is_active": True   # ensure active
            }}
        )

        new_article_ids = []

        for article_data in articles:
            existing = await db.articles.find_one({"source_url": article_data["source_url"]})
            if existing:
                continue

            # Detect breaking
            breaking = is_breaking(article_data.get("title_en", ""))
            article_data["is_breaking"] = breaking
            article_data["source_id"] = source["_id"]
            article_data["source_name"] = source["name"]
            article_data["scraped_at"] = datetime.utcnow()
            article_data["updated_at"] = datetime.utcnow()
            article_data["is_translated"] = False
            article_data["is_summarized"] = False
            article_data["is_categorized"] = False
            article_data["trending_score"] = 0.0
            article_data["view_count"] = 0
            article_data["city_tags"] = detect_cities(
                " ".join(
                    filter(
                        None,
                        [
                            article_data.get("title_en", ""),
                            article_data.get("body_en", ""),
                            article_data.get("summary_en", ""),
                            article_data.get("title_ur", ""),
                            article_data.get("body_ur", ""),
                            article_data.get("summary_ur", ""),
                        ],
                    )
                )
            )
            article_data["category"] = "general"
            article_data["title_ur"] = None
            article_data["body_ur"] = None
            article_data["summary_en"] = None
            article_data["summary_ur"] = None

            result = await db.articles.insert_one(article_data)
            new_article_ids.append(str(result.inserted_id))

            # If breaking, broadcast via WebSocket
            if breaking:
                broadcast_data = {
                    "type": "breaking",
                    "article_id": str(result.inserted_id),
                    "title_en": article_data["title_en"],
                    "title_ur": article_data.get("title_ur"),
                    "city": article_data["city_tags"][0] if article_data.get("city_tags") else "national",
                    "source": article_data["source_name"],
                    "published_at": article_data["published_at"].isoformat(),
                }
                await manager.broadcast_breaking(broadcast_data)

        # Update source last_scraped_at
        await db.sources.update_one(
            {"_id": source["_id"]},
            {"$set": {"last_scraped_at": datetime.utcnow(), "articles_today": len(new_article_ids)}}
        )
        # After processing articles
        # Log success
        await db.scrape_logs.insert_one({
            "source_id": source["_id"],
            "source_name": source.get("name"),
            "started_at": start_time,
            "duration_seconds": (datetime.utcnow() - start_time).total_seconds(),
            "articles_found": len(new_article_ids),
            "status": "success",
            "error_message": None
        })
        await mongodb.close()
        # Chain tasks: translate -> summarize -> categorize for each new article
        for aid in new_article_ids:
            translate_article.delay(aid)

        return f"Scraped {source['name']}: {len(new_article_ids)} new articles"
    
    return asyncio.run(_scrape())