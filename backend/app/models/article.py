from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field
from bson import ObjectId


class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")


class Article(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    source_id: PyObjectId
    source_name: str
    source_url: str
    image_url: Optional[str] = None

    title_en: str
    title_ur: Optional[str] = None
    body_en: str
    body_ur: Optional[str] = None
    summary_en: Optional[str] = None
    summary_ur: Optional[str] = None

    original_lang: str = "en"  # 'en' or 'ur'
    category: str = "general"
    city_tags: List[str] = []
    is_breaking: bool = False

    trending_score: float = 0.0
    view_count: int = 0

    is_translated: bool = False
    is_summarized: bool = False
    is_categorized: bool = False

    published_at: datetime
    scraped_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        populate_by_name = True