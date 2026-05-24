import asyncio
from datetime import datetime
from bson import ObjectId
from app.workers.celery_app import celery_app
from app.scrapers.ary import ARYScraper
from app.core.database import mongodb
from app.core.city_tagger import detect_cities
from app.workers.translate_task import translate_article
from app.workers.summarize_task import summarize_article
from app.workers.categorize_task import categorize_article
from app.core.websocket import manager

BREAKING_KEYWORDS = ["breaking", "urgent", "عاجل", "فوری", "BREAKING", "URGENT"]


def is_breaking(title: str) -> bool:
    if not title:
        return False
    title_lower = title.lower()
    return any(kw.lower() in title_lower for kw in BREAKING_KEYWORDS)


@celery_app.task(bind=True, max_retries=2)
def scrape_dawn(self):
    async def _scrape():
        await mongodb.connect()
        db = mongodb.get_db()

        source = await db.sources.find_one({"name": "Dawn"})
        if not source:
            source_doc = {
                "name": "Dawn",
                "base_url": "https://www.dawn.com",
                "feed_url": "https://www.dawn.com/feed",
                "language": "en",
                "scrape_interval_min": 30,
                "scraper_class": "DawnScraper",
                "source_weight": 1.0,
                "is_active": True,
                "created_at": datetime.utcnow(),
            }
            result = await db.sources.insert_one(source_doc)
            source_id = result.inserted_id
        else:
            source_id = source["_id"]

        scraper = ARYScraper()
        articles = await scraper.scrape()
        new_article_ids = []

        for article_data in articles:
            existing = await db.articles.find_one({"source_url": article_data["source_url"]})
            if existing:
                continue

            # Detect breaking
            breaking = is_breaking(article_data.get("title_en", ""))
            article_data["is_breaking"] = breaking
            article_data["source_id"] = source_id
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
            {"_id": source_id},
            {"$set": {"last_scraped_at": datetime.utcnow(), "articles_today": len(new_article_ids)}}
        )
        await mongodb.close()

        # Chain tasks: translate -> summarize -> categorize for each new article
        for aid in new_article_ids:
            translate_article.delay(aid)
            # We'll chain by calling next tasks inside each task, but to avoid deep coupling,
            # we let each task trigger the next. Alternatively, use Celery chain.
            # For simplicity and reliability, we call summarize after translate via a separate chain.
            # But since translate is async, we can do: after translate, call summarize.
            # However, we can't easily chain across tasks without a workflow. We'll create a combined task.
            # To strictly follow spec "chain tasks: scrape → translate → summarize → categorize",
            # we will have translate_task call summarize_task, and summarize_task call categorize_task.
            # This is implemented by modifying each task to call the next on completion.
            # I'll modify translate_task to call summarize_article.delay(article_id) after success.
            # Similarly summarize_task will call categorize_article.delay(article_id).
            # That preserves chaining.

        return f"Scraped Dawn: {len(new_article_ids)} new articles"

    try:
        return asyncio.run(_scrape())
    except Exception as e:
        raise self.retry(exc=e, countdown=60)