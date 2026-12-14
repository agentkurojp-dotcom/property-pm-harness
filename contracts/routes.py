"""Routes for the contracts API."""

from fastapi import FastAPI
from management import router as management_router
from versions import router as versions_router
from signatures import router as signatures_router

app = FastAPI(title="Contracts API")

app.include_router(management_router, prefix="/api/v1")
app.include_router(versions_router, prefix="/api/v1")
app.include_router(signatures_router, prefix="/api/v1")

# Health endpoint
@app.get("/health")
async def health():
    return {"status": "healthy"}