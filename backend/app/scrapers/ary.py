# app/scrapers/ary.py
import asyncio
from datetime import datetime
from typing import List, Dict, Any
from urllib.parse import urljoin
from .base import BaseScraper


class ARYScraper(BaseScraper):
    SOURCE_NAME = "ARY News"
    BASE_URL = "https://arynews.tv"
    RSS_URL = "https://arynews.tv/feed/"

    async def scrape(self) -> List[Dict[str, Any]]:
        soup = await self.fetch_soup(self.RSS_URL, is_rss=True)
        items = soup.find_all("item")
        if not items:
            return []

        semaphore = asyncio.Semaphore(5)

        async def fetch_article(item):
            async with semaphore:
                link_tag = item.find("link")
                if not link_tag:
                    return None
                # URL is directly inside the <link> tag for this feed
                link = link_tag.get_text(strip=True)
                if not link or not link.startswith("http"):
                    return None

                title_tag = item.find("title")
                title = title_tag.get_text(strip=True) if title_tag else ""

                pub_date_tag = item.find("pubDate")
                published_at = self._parse_date(
                    pub_date_tag.get_text(strip=True) if pub_date_tag else None
                )


                # Always fetch article body from the article page to avoid
                # inconsistent <content:encoded> parsing issues.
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

        tasks = [fetch_article(item) for item in items[:15]]
        results = await asyncio.gather(*tasks)
        return [r for r in results if r is not None]

    async def _extract_article_body(self, url: str):
        try:
            soup = await self.fetch_soup(url)
            content_div = (
                soup.find("div", class_="entry-content")
                or soup.find("div", class_="post-content")
                or soup.find("article")
            )
            if content_div:
                for tag in content_div.find_all(["script", "style", "aside", "iframe"]):
                    tag.decompose()
                body = " ".join(content_div.get_text(separator="\n", strip=True).split())
            else:
                body = ""
            image = None
            og = soup.find("meta", property="og:image")
            if og and og.get("content"):
                image = og["content"]
            return body, image
        except Exception:
            return "", None

    def _parse_date(self, date_str: str | None) -> datetime | None:
        if not date_str:
            return None
        from email.utils import parsedate_to_datetime
        try:
            return parsedate_to_datetime(date_str)
        except Exception:
            return None