"""Contract signature routes."""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
from uuid import uuid4
from datetime import datetime, timezone

router = APIRouter(prefix="/contracts", tags=["signatures"])

# Mock in-memory storage
signatures_db = {}

class SignatureBase(BaseModel):
    signer_name: str
    signer_email: str
    signature_data: str  # base64 encoded or similar

class SignatureCreate(SignatureBase):
    pass

from pydantic import ConfigDict


class SignatureResponse(SignatureBase):
    id: str
    contract_id: str
    signed_at: datetime

    model_config = ConfigDict(from_attributes=True)


@router.get("/{contract_id}/signatures", response_model=List[SignatureResponse])
async def list_signatures(contract_id: str):
    """List all signatures for a contract."""
    return signatures_db.get(contract_id, [])


@router.post("/{contract_id}/signatures", response_model=SignatureResponse, status_code=status.HTTP_201_CREATED)
async def create_signature(contract_id: str, signature: SignatureCreate):
    """Add a signature to a contract."""
    if contract_id not in signatures_db:
        signatures_db[contract_id] = []
    
    new_signature = SignatureResponse(
        id=str(uuid4()),
        contract_id=contract_id,
        signed_at=datetime.now(timezone.utc),
        **signature.model_dump()
    )
    signatures_db[contract_id].append(new_signature)
    return new_signature