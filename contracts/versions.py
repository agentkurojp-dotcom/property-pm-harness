"""Contract version routes."""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
from uuid import uuid4
from datetime import datetime, timezone

router = APIRouter(prefix="/contracts", tags=["versions"])

# Mock in-memory storage
versions_db = {}

class VersionBase(BaseModel):
    content: str
    changelog: Optional[str] = None

class VersionCreate(VersionBase):
    pass

from pydantic import ConfigDict


class VersionResponse(VersionBase):
    id: str
    contract_id: str
    version_number: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


@router.get("/{contract_id}/versions", response_model=List[VersionResponse])
async def list_versions(contract_id: str):
    """List all versions for a contract."""
    return versions_db.get(contract_id, [])


@router.post("/{contract_id}/versions", response_model=VersionResponse, status_code=status.HTTP_201_CREATED)
async def create_version(contract_id: str, version: VersionCreate):
    """Create a new version for a contract."""
    if contract_id not in versions_db:
        versions_db[contract_id] = []
    
    version_number = len(versions_db[contract_id]) + 1
    new_version = VersionResponse(
        id=str(uuid4()),
        contract_id=contract_id,
        version_number=version_number,
        created_at=datetime.now(timezone.utc),
        **version.model_dump()
    )
    versions_db[contract_id].append(new_version)
    return new_version