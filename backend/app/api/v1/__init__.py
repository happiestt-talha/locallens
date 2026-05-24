from fastapi import APIRouter
from .feed import router as feed_router
from .articles import router as articles_router
from .sources import router as sources_router
from .cities import router as cities_router
from .categories import router as categories_router
from .trending import router as trending_router
from .search import router as search_router
from .breaking import router as breaking_router
from .translate import router as translate_router

router = APIRouter(prefix="/api/v1")
router.include_router(feed_router, tags=["feed"])
router.include_router(articles_router, tags=["articles"])
router.include_router(sources_router, tags=["sources"])
router.include_router(cities_router, tags=["cities"])
router.include_router(categories_router, tags=["categories"])
router.include_router(trending_router, tags=["trending"])
router.include_router(search_router, tags=["search"])
router.include_router(breaking_router, tags=["breaking"])
router.include_router(translate_router, tags=["translate"])