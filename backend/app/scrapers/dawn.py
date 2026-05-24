# app/scrapers/dawn.py
import asyncio
from datetime import datetime
from typing import List, Dict, Any
from urllib.parse import urljoin
from bs4 import BeautifulSoup
from .base import BaseScraper


class DawnScraper(BaseScraper):
    SOURCE_NAME = "Dawn"
    BASE_URL = "https://www.dawn.com"
    RSS_URL = "https://www.dawn.com/feed"

    async def scrape(self) -> List[Dict[str, Any]]:
        # 1. Get RSS feed
        soup = await self.fetch_soup(self.RSS_URL)
        items = soup.find_all("item")
        if not items:
            return []

        articles = []
        # Use semaphore to limit concurrent article body fetching
        semaphore = asyncio.Semaphore(5)

        async def fetch_article(item):
            async with semaphore:
                link_tag = item.find("link")
                if not link_tag:
                    return None
                link = link_tag.text.strip()
                title_tag = item.find("title")
                title = title_tag.text.strip() if title_tag else ""
                pub_date_tag = item.find("pubdate")
                pub_date_str = pub_date_tag.text.strip() if pub_date_tag else None
                published_at = self._parse_date(pub_date_str)

                # Fetch full article body
                body, image = await self._extract_article_body(link)
                if not body:
                    return None

                return {
                    "source_url": link,
                    "title_en": title,
                    "body_en": body,
                    "image_url": image,
                    "published_at": published_at or datetime.utcnow(),
                    "original_lang": "en",
                    "source_name": self.SOURCE_NAME,
                }

        tasks = [fetch_article(item) for item in items[:15]]  # limit to 15 per run
        results = await asyncio.gather(*tasks)
        articles = [r for r in results if r is not None]
        return articles

    async def _extract_article_body(self, url: str):
        try:
            soup = await self.fetch_soup(url)
            # Dawn article body is usually inside <div class="story__content">
            content_div = soup.find("div", class_="story__content")
            if not content_div:
                # fallback: article tag or main
                content_div = soup.find("article") or soup.find("main")
            if content_div:
                # Remove unwanted elements
                for unwanted in content_div.find_all(["script", "style", "aside", "figure"]):
                    unwanted.decompose()
                text = content_div.get_text(separator="\n", strip=True)
                text = " ".join(text.split())
            else:
                text = ""

            # Extract image from meta og:image or first img in content
            image = None
            og_image = soup.find("meta", property="og:image")
            if og_image and og_image.get("content"):
                image = og_image["content"]
            else:
                img_tag = soup.find("img")
                if img_tag and img_tag.get("src"):
                    image = urljoin(url, img_tag["src"])

            return text, image
        except Exception:
            return "", None

    def _parse_date(self, date_str: str | None) -> datetime | None:
        if not date_str:
            return None
        # Dawn uses RFC 822 format, e.g., "Tue, 28 May 2025 12:34:56 +0000"
        from email.utils import parsedate_to_datetime
        try:
            return parsedate_to_datetime(date_str)
        except Exception:
            return None