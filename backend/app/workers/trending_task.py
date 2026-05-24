import asyncio
from datetime import datetime, timedelta
from bson import ObjectId
from app.workers.celery_app import celery_app
from app.core.database import mongodb


@celery_app.task
def calculate_trending_scores():
    async def _calc():
        await mongodb.connect()
        db = mongodb.get_db()
        now = datetime.utcnow()
        cutoff = now - timedelta(hours=24)

        # Get all articles from last 24h
        cursor = db.articles.find({"published_at": {"$gte": cutoff}})
        articles = await cursor.to_list(length=1000)

        if not articles:
            await mongodb.close()
            return "No articles in last 24h"

        # Get source weights
        sources = await db.sources.find({}).to_list(length=100)
        source_weights = {str(s["_id"]): s.get("source_weight", 0.9) for s in sources}

        # Find max view_count for normalization
        max_views = max((a.get("view_count", 0) for a in articles), default=1)

        updates = []
        for art in articles:
            hours_since = (now - art["published_at"]).total_seconds() / 3600.0
            recency_score = max(0, 1 - (hours_since / 24))

            source_id_str = str(art["source_id"])
            source_weight = source_weights.get(source_id_str, 0.9)

            view_count = art.get("view_count", 0)
            view_velocity = view_count / (max_views + 1)  # simple proxy; spec suggests views_last_2_hours

            trending_score = (recency_score * 0.6) + (source_weight * 0.2) + (view_velocity * 0.2)

            updates.append((art["_id"], trending_score))

        for oid, score in updates:
            await db.articles.update_one({"_id": oid}, {"$set": {"trending_score": score}})

        await mongodb.close()
        return f"Updated trending scores for {len(updates)} articles"

    return asyncio.run(_calc())