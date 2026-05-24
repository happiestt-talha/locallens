# app/workers/summarize_task.py
import asyncio
from groq import AsyncGroq
from bson import ObjectId
from app.workers.celery_app import celery_app
from app.core.database import mongodb
from app.core.config import settings

_groq_client = None

def get_groq_client():
    global _groq_client
    if _groq_client is None:
        _groq_client = AsyncGroq(api_key=settings.groq_api_key)
    return _groq_client


@celery_app.task(bind=True, max_retries=2)
def summarize_article(self, article_id: str):
    async def _summarize():
        await mongodb.connect()
        db = mongodb.get_db()
        article = await db.articles.find_one({"_id": ObjectId(article_id)})
        if not article:
            await mongodb.close()
            return "Article not found"

        english_text = article.get("body_en", "")
        if english_text and not article.get("summary_en"):
            prompt_en = f"""Summarize the following news article in exactly 3 short sentences. Be concise and factual.

Article: {english_text[:3000]}

Summary:"""
            groq_client = get_groq_client()
            response_en = await groq_client.chat.completions.create(
                model="llama-3.1-8b-instant",   # free, fast
                max_tokens=200,
                temperature=0.3,
                messages=[{"role": "user", "content": prompt_en}]
            )
            summary_en = response_en.choices[0].message.content.strip()

            from deep_translator import GoogleTranslator
            translator = GoogleTranslator(source="en", target="ur")
            summary_ur = translator.translate(summary_en)

            await db.articles.update_one(
                {"_id": ObjectId(article_id)},
                {"$set": {"summary_en": summary_en, "summary_ur": summary_ur, "is_summarized": True, "updated_at": asyncio.get_event_loop().time()}}
            )
            from app.workers.categorize_task import categorize_article
            categorize_article.delay(article_id)

        await mongodb.close()
        return f"Summarized article {article_id}"

    try:
        return asyncio.run(_summarize())
    except Exception as e:
        raise self.retry(exc=e, countdown=120)