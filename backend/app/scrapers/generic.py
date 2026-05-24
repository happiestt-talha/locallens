import asyncio
from datetime import datetime
from typing import List, Dict, Any
import feedparser
from newspaper import Article
import httpx
from .base import BaseScraper
from app.core.config import settings


class GenericFeedScraper(BaseScraper):
    """
    Universal scraper that works with any RSS/Atom feed.
    Uses newspaper3k to extract full article content from each URL.
    """

    def __init__(self, feed_url: str, source_name: str):
        self.feed_url = feed_url
        self.source_name = source_name
        super().__init__()

    async def scrape(self) -> List[Dict[str, Any]]:
        # 1. Fetch and parse feed
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            resp = await client.get(self.feed_url, headers=self.headers)
            resp.raise_for_status()
            feed = feedparser.parse(resp.text)

        articles = []
        # Process up to 20 most recent items
        for entry in feed.entries[:20]:
            url = entry.get("link")
            if not url:
                continue

            title = entry.get("title", "")
            published_str = entry.get("published", entry.get("pubDate", ""))
            published_at = self._parse_date(published_str) or datetime.utcnow()

            # 2. Extract full article content using newspaper3k
            # newspaper3k is synchronous, but we can run it in thread pool
            article_data = await asyncio.to_thread(self._extract_article, url)

            if not article_data["body"]:
                continue  # skip if no body extracted

            articles.append({
                "source_url": url,
                "title_en": title or article_data["title"],
                "body_en": article_data["body"],
                "image_url": article_data["image"],
                "published_at": published_at,
                "original_lang": "en",  # assume English; translation will handle others
                "source_name": self.source_name,
            })

        return articles

    def _extract_article(self, url: str) -> Dict[str, Any]:
        """Extract title, body, image from a news article URL."""
        try:
            article = Article(url, language="en")
            article.download()
            article.parse()
            return {
                "title": article.title or "",
                "body": article.text or "",
                "image": article.top_image or None,
            }
        except Exception:
            return {"title": "", "body": "", "image": None}

    def _parse_date(self, date_str: str) -> datetime | None:
        if not date_str:
            return None
        # feedparser already gives a struct_time; we can use it
        # but entry.published_parsed is available. For simplicity:
        try:
            from email.utils import parsedate_to_datetime
            return parsedate_to_datetime(date_str)
        except Exception:
            return None