import httpx
import pytest

from backend.app.core.config import settings
from backend.app.services.vision.vlm_adapter import ModularVLMAdapter


@pytest.mark.anyio
async def test_gemini_request_uses_configured_model(monkeypatch):
    requests = []

    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": (
                                        '{"product_name":"Oat milk","category":"Beverage",'
                                        '"confidence":0.95,"is_supported_product":true,'
                                        '"description":"A carton of oat milk."}'
                                    )
                                }
                            ]
                        }
                    }
                ]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            self.timeout = timeout

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_value, traceback):
            return None

        async def post(self, url, headers=None, json=None):
            requests.append((url, json))
            return FakeResponse()

    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(settings, "GEMINI_MODEL", "test-model")
    monkeypatch.setattr(settings, "VLM_PROVIDER", "gemini")
    monkeypatch.setattr(httpx, "AsyncClient", FakeAsyncClient)

    result = await ModularVLMAdapter().understand_product(
        image_bytes=b"test-image",
        content_type="image/png",
    )

    assert "/models/test-model:generateContent" in requests[0][0]
    assert result.provider_name == "gemini_vision"
    assert result.product_name == "Oat milk"
