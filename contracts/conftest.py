import pytest
from fastapi.testclient import TestClient
import sys
import os

# Add contracts directory to path
sys.path.insert(0, os.path.dirname(__file__))

from routes import app


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
