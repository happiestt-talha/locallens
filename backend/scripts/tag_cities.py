import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.city_tagger import detect_cities
from app.core.database import mongodb


async def tag_existing_articles() -> None:
    await mongodb.connect()
    db = mongodb.get_db()
    query = {
        "$or": [
            {"city_tags": []},
            {"city_tags": {"$exists": False}},
            {"city_tags": None},
        ]
    }
    cursor = db.articles.find(query)

    processed = 0
    tagged_cities = 0
    tagged_national = 0

    async for article in cursor:
        processed += 1
        text = " ".join(
            filter(
                None,
                [
                    article.get("title_en", ""),
                    article.get("body_en", ""),
                    article.get("summary_en", ""),
                    article.get("title_ur", ""),
                    article.get("body_ur", ""),
                    article.get("summary_ur", ""),
                ],
            )
        )
        city_tags = detect_cities(text)
        if city_tags == ["national"]:
            tagged_national += 1
        else:
            tagged_cities += 1

        await db.articles.update_one(
            {"_id": article["_id"]},
            {"$set": {"city_tags": city_tags}},
        )

    await mongodb.close()

    print(f"Processed articles: {processed}")
    print(f"Tagged with cities: {tagged_cities}")
    print(f"Tagged as national: {tagged_national}")


if __name__ == "__main__":
    asyncio.run(tag_existing_articles())
