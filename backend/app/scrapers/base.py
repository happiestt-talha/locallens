# app/scrapers/base.py
from abc import ABC, abstractmethod
from typing import List, Dict, Any
import httpx
from bs4 import BeautifulSoup
from app.core.config import settings


class BaseScraper(ABC):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
    }


    async def fetch_soup(self, url: str, is_rss: bool = False) -> BeautifulSoup:
        async with httpx.AsyncClient(headers=self.headers, timeout=30.0) as client:
            resp = await client.get(url, follow_redirects=True)
            resp.raise_for_status()
            parser = "lxml-xml" if is_rss else "lxml"
            return BeautifulSoup(resp.text, parser)

    @abstractmethod
    async def scrape(self) -> List[Dict[str, Any]]:
        """Return list of article dicts with at least:
        source_url, title_en, body_en, published_at, image_url (optional)
        """
        pass