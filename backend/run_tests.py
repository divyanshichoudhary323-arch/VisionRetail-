import asyncio
import sys
import httpx
from backend.app.main import app

async def run_all_tests():
    print("Starting backend tests...")
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Test 1: Root endpoint
        res_root = await client.get("/")
        assert res_root.status_code == 200, f"Expected 200, got {res_root.status_code}"
        data_root = res_root.json()
        assert "message" in data_root
        assert "health" in data_root
        print("PASS: Root endpoint test")

        # Test 2: Health check endpoint
        res_health = await client.get("/api/v1/health")
        assert res_health.status_code == 200, f"Expected 200, got {res_health.status_code}"
        data_health = res_health.json()
        assert data_health["status"] == "healthy"
        assert data_health["app_name"] == "VisionRetail API"
        assert data_health["version"] == "1.0.0"
        assert "timestamp" in data_health
        assert "Module 1" in data_health["module"]
        assert data_health["database_status"] in ["connected", "unreachable"]
        print("PASS: Health check endpoint test")

        # Test 3: CORS Headers
        res_cors = await client.options(
            "/api/v1/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET"
            }
        )
        assert res_cors.status_code == 200, f"Expected 200, got {res_cors.status_code}"
        assert res_cors.headers.get("access-control-allow-origin") == "http://localhost:5173"
        print("PASS: CORS headers test")

    print("\nALL BACKEND UNIT TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_all_tests())
