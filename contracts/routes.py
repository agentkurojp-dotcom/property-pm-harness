"""Routes for the contracts API."""

from fastapi import APIRouter
from .management import router as management_router
from .versions import router as versions_router
from .signatures import router as signatures_router

router = APIRouter()

router.include_router(management_router)
router.include_router(versions_router)
router.include_router(signatures_router)