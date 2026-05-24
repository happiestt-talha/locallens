import asyncio
import os
import json
from groq import AsyncGroq
from bson import ObjectId
from app.workers.celery_app import celery_app
from app.core.database import mongodb
from app.core.city_tagger import detect_cities
from app.core.config import settings

_groq_client = None

def get_groq_client():
    global _groq_client
    if _groq_client is None:
        _groq_client = AsyncGroq(api_key=settings.groq_api_key)
    return _groq_client

CATEGORIES = ["politics", "sports", "business", "crime", "technology", "weather", "entertainment", "general"]
CITIES = [
    "Lahore",
    "Karachi",
    "Islamabad",
    "Peshawar",
    "Quetta",
    "Rawalpindi",
    "Multan",
    "Faisalabad",
    "Sialkot",
    "Gujranwala",
    "Hyderabad",
    "Sukkur",
    "Larkana",
    "Mirpur",
    "Muzaffarabad",
    "Abbottabad",
    "Mardan",
    "Swat",
    "Dera Ghazi Khan",
    "Bahawalpur",
]


@celery_app.task(bind=True, max_retries=2)
def categorize_article(self, article_id: str):
    async def _categorize():
        await mongodb.connect()
        db = mongodb.get_db()
        article = await db.articles.find_one({"_id": ObjectId(article_id)})
        if not article:
            await mongodb.close()
            return "Article not found"

        title = article.get("title_en", "")
        body = article.get("body_en", "")[:2000]

        prompt = f"""Classify this Pakistani news article. Return a JSON object with two keys:
- "category": one of {CATEGORIES}
- "city_tags": a list of city names from {CITIES} that are mentioned (may be empty)

Article title: {title}
Article body: {body}

Return ONLY valid JSON, no extra text."""
        groq_client = get_groq_client()
        response = await groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            max_tokens=300,
            temperature=0.2,
            messages=[{"role": "user", "content": prompt}]
        )
        result_text = response.choices[0].message.content.strip()
        # Extract JSON
        try:
            if result_text.startswith("```json"):
                result_text = result_text.split("```json")[1].split("```")[0].strip()
            result = json.loads(result_text)
            category = result.get("category", "general")
            city_tags = result.get("city_tags", [])
            if category not in CATEGORIES:
                category = "general"
            city_tags = [c for c in city_tags if c in CITIES]
            if not city_tags:
                city_tags = detect_cities(title + "\n" + body)
        except Exception:
            category = "general"
            city_tags = detect_cities(title + "\n" + body)

        await db.articles.update_one(
            {"_id": ObjectId(article_id)},
            {"$set": {"category": category, "city_tags": city_tags, "is_categorized": True, "updated_at": asyncio.get_event_loop().time()}}
        )
        await mongodb.close()
        return f"Categorized article {article_id} as {category} with cities {city_tags}"

    try:
        return asyncio.run(_categorize())
    except Exception as e:
        raise self.retry(exc=e, countdown=60)