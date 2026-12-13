import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from fastapi.testclient import TestClient
from routes import app


def test_app_import():
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
