import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

import pytest
from fastapi.testclient import TestClient
from routes import app


class TestManagement:
    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = TestClient(app)

    def test_health_endpoint(self):
        response = self.client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy"}

    def test_create_contract_valid(self):
        payload = {
            "title": "Test Contract",
            "description": "A test contract",
            "content": "Contract content here"
        }
        response = self.client.post("/api/v1/contracts", json=payload)
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == payload["title"]
        assert "id" in data

    def test_create_contract_invalid(self):
        payload = {"title": ""}  # missing required fields
        response = self.client.post("/api/v1/contracts", json=payload)
        assert response.status_code == 422

    def test_list_contracts(self):
        response = self.client.get("/api/v1/contracts")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_get_contract_not_found(self):
        response = self.client.get("/api/v1/contracts/99999")
        assert response.status_code == 404

    def test_update_contract(self):
        # First create
        create_resp = self.client.post("/api/v1/contracts", json={
            "title": "Original",
            "content": "Original content"
        })
        contract_id = create_resp.json()["id"]

        # Then update
        update_resp = self.client.put(f"/api/v1/contracts/{contract_id}", json={"title": "Updated"})
        assert update_resp.status_code == 200
        assert update_resp.json()["title"] == "Updated"

    def test_delete_contract(self):
        create_resp = self.client.post("/api/v1/contracts", json={
            "title": "To Delete",
            "content": "Delete me"
        })
        contract_id = create_resp.json()["id"]

        del_resp = self.client.delete(f"/api/v1/contracts/{contract_id}")
        assert del_resp.status_code == 204

        get_resp = self.client.get(f"/api/v1/contracts/{contract_id}")
        assert get_resp.status_code == 404
