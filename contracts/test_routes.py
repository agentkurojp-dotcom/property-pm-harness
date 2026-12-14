import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

import pytest
from fastapi.testclient import TestClient
from routes import app


class TestRoutesIntegration:
    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = TestClient(app)

    def test_full_contract_version_signature_flow(self):
        # Create contract
        contract_resp = self.client.post("/api/v1/contracts", json={
            "title": "Integration Test Contract",
            "description": "Full flow test",
            "content": "Contract content"
        })
        assert contract_resp.status_code == 201
        contract_id = contract_resp.json()["id"]

        # Create version
        version_resp = self.client.post(f"/api/v1/contracts/{contract_id}/versions", json={
            "content": "Lease agreement content v1",
            "changelog": "Initial version"
        })
        assert version_resp.status_code == 201
        version_id = version_resp.json()["id"]

        # Add signatures
        sig1 = self.client.post(f"/api/v1/contracts/{contract_id}/signatures", json={
            "signer_name": "Tenant Name",
            "signer_email": "tenant@test.com",
            "signature_data": "tenant_sig_base64"
        })
        assert sig1.status_code == 201

        sig2 = self.client.post(f"/api/v1/contracts/{contract_id}/signatures", json={
            "signer_name": "Owner Name",
            "signer_email": "owner@test.com",
            "signature_data": "owner_sig_base64"
        })
        assert sig2.status_code == 201

        # Verify versions
        versions_resp = self.client.get(f"/api/v1/contracts/{contract_id}/versions")
        assert versions_resp.status_code == 200
        assert len(versions_resp.json()) >= 1

        # Verify signatures
        sigs_resp = self.client.get(f"/api/v1/contracts/{contract_id}/signatures")
        assert sigs_resp.status_code == 200
        assert len(sigs_resp.json()) == 2

    def test_health_endpoint(self):
        health = self.client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

    def test_openapi_docs(self):
        # Test that OpenAPI docs are accessible
        docs = self.client.get("/docs")
        assert docs.status_code == 200
        assert "text/html" in docs.headers.get("content-type", "")
