import asyncio
from datetime import datetime
from celery import shared_task
from app.core.database import mongodb

@shared_task
def reactivate_sources():
    async def _reactivate():
        await mongodb.connect()
        db = mongodb.get_db()
        now = datetime.utcnow()
        result = await db.sources.update_many(
            {
                "is_active": False,
                "cooldown_until": {"$lte": now}
            },
            {"$set": {"is_active": True, "cooldown_until": None, "error_count": 0}}
        )
        await mongodb.close()
        return f"Reactivated {result.modified_count} sources"
    return asyncio.run(_reactivate())
