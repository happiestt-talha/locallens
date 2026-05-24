from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from bson import ObjectId


class Source(BaseModel):
    id: Optional[ObjectId] = Field(default=None, alias="_id")
    name: str
    base_url: str
    feed_url: str
    language: str  # 'en', 'ur', 'both'
    scrape_interval_min: int = 30
    scraper_class: str
    source_weight: float = 0.9   # Dawn=1.0, Geo=0.95, etc.
    is_active: bool = True
    last_scraped_at: Optional[datetime] = None
    articles_today: int = 0
    error_count: int = 0
    last_error_at: Optional[datetime] = None
    cooldown_until: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        populate_by_name = True