import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

import pytest
from fastapi.testclient import TestClient
from routes import app


class TestSignatures:
    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = TestClient(app)

    def test_create_signature(self):
        # Create contract -> signature
        contract_resp = self.client.post("/api/v1/contracts", json={
            "title": "Test Contract",
            "content": "Contract content"
        })
        contract_id = contract_resp.json()["id"]

        resp = self.client.post(f"/api/v1/contracts/{contract_id}/signatures", json={
            "signer_name": "John Doe",
            "signer_email": "john@example.com",
            "signature_data": "base64_signature_data"
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["signer_name"] == "John Doe"
        assert data["signer_email"] == "john@example.com"

    def test_list_signatures(self):
        contract_resp = self.client.post("/api/v1/contracts", json={
            "title": "Test Contract",
            "content": "Contract content"
        })
        contract_id = contract_resp.json()["id"]

        self.client.post(f"/api/v1/contracts/{contract_id}/signatures", json={
            "signer_name": "Jane Doe",
            "signer_email": "jane@example.com",
            "signature_data": "sig1"
        })

        resp = self.client.get(f"/api/v1/contracts/{contract_id}/signatures")
        assert resp.status_code == 200
        sigs = resp.json()
        assert isinstance(sigs, list)
        assert len(sigs) >= 1

    def test_signature_missing_fields(self):
        contract_resp = self.client.post("/api/v1/contracts", json={
            "title": "Test Contract",
            "content": "Contract content"
        })
        contract_id = contract_resp.json()["id"]

        resp = self.client.post(f"/api/v1/contracts/{contract_id}/signatures", json={
            "signer_name": "John"  # missing email and signature_data
        })
        assert resp.status_code == 422
