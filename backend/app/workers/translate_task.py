# app/workers/translate_task.py
import asyncio
from deep_translator import GoogleTranslator
from bson import ObjectId
from app.workers.celery_app import celery_app
from app.core.database import mongodb

# Initialize translator once per worker (lazy)
_translator_en_to_ur = None
_translator_ur_to_en = None


def get_translator_en_ur():
    global _translator_en_to_ur
    if _translator_en_to_ur is None:
        _translator_en_to_ur = GoogleTranslator(source="en", target="ur")
    return _translator_en_to_ur


def get_translator_ur_en():
    global _translator_ur_to_en
    if _translator_ur_to_en is None:
        _translator_ur_to_en = GoogleTranslator(source="ur", target="en")
    return _translator_ur_to_en


@celery_app.task(bind=True, max_retries=2)
def translate_article(self, article_id: str):
    async def _translate():
        await mongodb.connect()
        db = mongodb.get_db()
        article = await db.articles.find_one({"_id": ObjectId(article_id)})
        if not article:
            await mongodb.close()
            return "Article not found"

        original_lang = article.get("original_lang", "en")
        updates = {}

        if original_lang == "en":
            # Translate title and body to Urdu
            if not article.get("title_ur"):
                try:
                    translator = get_translator_en_ur()
                    updates["title_ur"] = translator.translate(article["title_en"])
                except Exception as e:
                    updates["title_ur"] = None
            if not article.get("body_ur"):
                try:
                    translator = get_translator_en_ur()
                    # Truncate body to 2000 chars to avoid rate limits
                    body_text = article["body_en"][:2000]
                    updates["body_ur"] = translator.translate(body_text)
                except Exception:
                    updates["body_ur"] = None
        else:  # urdu
            if not article.get("title_en"):
                try:
                    translator = get_translator_ur_en()
                    updates["title_en"] = translator.translate(article["title_ur"])
                except Exception:
                    updates["title_en"] = None
            if not article.get("body_en"):
                try:
                    translator = get_translator_ur_en()
                    body_text = article["body_ur"][:2000]
                    updates["body_en"] = translator.translate(body_text)
                except Exception:
                    updates["body_en"] = None

        if updates:
            updates["is_translated"] = True
            updates["updated_at"] = asyncio.get_event_loop().time()  # placeholder, will be overwritten by db default
            await db.articles.update_one({"_id": ObjectId(article_id)}, {"$set": updates})
            # Trigger summarization after successful translation
            from app.workers.summarize_task import summarize_article
            summarize_article.delay(article_id)
        await mongodb.close()
        return f"Translated article {article_id}: {updates.keys()}"

    try:
        return asyncio.run(_translate())
    except Exception as e:
        raise self.retry(exc=e, countdown=60)