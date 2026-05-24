from fastapi import APIRouter, HTTPException, Request
from app.core.rate_limit import limiter
from pydantic import BaseModel
from deep_translator import GoogleTranslator

router = APIRouter()


class TranslateRequest(BaseModel):
    text: str
    target_lang: str  # 'en' or 'ur'


@router.post("/translate")
@limiter.limit("100/minute")
async def translate_text(request: Request, req: TranslateRequest):
    try:
        if req.target_lang == "ur":
            translator = GoogleTranslator(source="en", target="ur")
        elif req.target_lang == "en":
            translator = GoogleTranslator(source="ur", target="en")
        else:
            raise HTTPException(status_code=400, detail="target_lang must be 'en' or 'ur'")
        translated = translator.translate(req.text)
        return {"success": True, "translated_text": translated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))