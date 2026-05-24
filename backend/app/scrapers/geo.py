# app/scrapers/geo.py
import asyncio
from datetime import datetime
from typing import List, Dict, Any
from urllib.parse import urljoin
from .base import BaseScraper


class GeoScraper(BaseScraper):
    SOURCE_NAME = "Geo News"
    BASE_URL = "https://www.geo.tv"
    RSS_URL = "https://www.geo.tv/rss/1"

    async def scrape(self) -> List[Dict[str, Any]]:
        soup = await self.fetch_soup(self.RSS_URL, is_rss=True)
        items = soup.find_all("item")
        if not items:
            return []

        semaphore = asyncio.Semaphore(5)

        async def fetch_article(item):
            async with semaphore:
                # Geo RSS uses <link> as a navigation text node (sibling of <title>),
                # so we grab it via next_sibling of the tag, with a fallback to .text
                link_tag = item.find("link")
                if not link_tag:
                    return None
                # In some RSS parsers the URL sits as a text node after <link/>
                link = (
                    link_tag.next_sibling.strip()
                    if link_tag.next_sibling and link_tag.next_sibling.strip()
                    else link_tag.get_text(strip=True)
                )
                if not link or not link.startswith("http"):
                    return None

                title_tag = item.find("title")
                title = title_tag.get_text(strip=True) if title_tag else ""

                pub_date_tag = item.find("pubdate")
                published_at = self._parse_date(
                    pub_date_tag.get_text(strip=True) if pub_date_tag else None
                )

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

            # Geo article body selectors in priority order
            content_div = (
                soup.find("div", class_="story-content")
                or soup.find("div", class_="article-body")
                or soup.find("div", class_="content-area")
                or soup.find("article")
                or soup.find("main")
            )

            if content_div:
                for unwanted in content_div.find_all(
                    ["script", "style", "aside", "figure", "iframe", "noscript"]
                ):
                    unwanted.decompose()
                text = " ".join(content_div.get_text(separator="\n", strip=True).split())
            else:
                text = ""

            image = None
            og_image = soup.find("meta", property="og:image")
            if og_image and og_image.get("content"):
                image = og_image["content"]
            else:
                img_tag = content_div.find("img") if content_div else None
                if img_tag and img_tag.get("src"):
                    image = urljoin(url, img_tag["src"])

            return text, image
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