"""Contract management routes."""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
from uuid import uuid4

router = APIRouter(prefix="/contracts", tags=["contracts"])

# Mock in-memory storage
contracts_db = {}

class ContractBase(BaseModel):
    title: str
    description: Optional[str] = None
    content: str

class ContractCreate(ContractBase):
    pass

class ContractUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None

from pydantic import ConfigDict


class ContractResponse(ContractBase):
    id: str
    version: int = 1

    model_config = ConfigDict(from_attributes=True)


@router.get("", response_model=List[ContractResponse])
async def list_contracts():
    """List all contracts."""
    return list(contracts_db.values())


@router.get("/{contract_id}", response_model=ContractResponse)
async def get_contract(contract_id: str):
    """Get a contract by ID."""
    if contract_id not in contracts_db:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contract not found")
    return contracts_db[contract_id]


@router.post("", response_model=ContractResponse, status_code=status.HTTP_201_CREATED)
async def create_contract(contract: ContractCreate):
    """Create a new contract."""
    contract_id = str(uuid4())
    new_contract = ContractResponse(id=contract_id, **contract.model_dump())
    contracts_db[contract_id] = new_contract
    return new_contract


@router.put("/{contract_id}", response_model=ContractResponse)
async def update_contract(contract_id: str, contract_update: ContractUpdate):
    """Update a contract."""
    if contract_id not in contracts_db:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contract not found")
    
    existing = contracts_db[contract_id]
    update_data = contract_update.model_dump(exclude_unset=True)
    updated = existing.model_copy(update=update_data)
    contracts_db[contract_id] = updated
    return updated


@router.delete("/{contract_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_contract(contract_id: str):
    """Delete a contract."""
    if contract_id not in contracts_db:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contract not found")
    del contracts_db[contract_id]