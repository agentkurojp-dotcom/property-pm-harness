#!/usr/bin/env python3
"""Generate OpenAPI JSON from FastAPI app"""
import json
from routes import app

if __name__ == "__main__":
    openapi = app.openapi()
    with open("openapi.json", "w") as f:
        json.dump(openapi, f, indent=2)
    print("Generated openapi.json")
