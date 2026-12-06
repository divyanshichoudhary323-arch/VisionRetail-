import base64
import hashlib
import json
from typing import Optional

from backend.app.core.config import settings
from backend.app.services.vision.base import (
    VisionLanguageAdapter,
    VLMUnderstandingResult,
    DetectionResult,
    VisionAdapterError,
)

DEMO_CATALOG = [
    {
        "keywords": ["almond", "milk", "nut", "dairy_alt"],
        "product_name": "Organic Almond Milk (Unsweetened, 1L)",
        "category": "Plant-Based Beverage",
        "confidence": 0.94,
        "description": "Demo sample: Unsweetened almond milk carton, 1 liter. Commonly stored in refrigerated or shelf-stable dairy alternative aisles.",
    },
    {
        "keywords": ["oat", "oatmilk"],
        "product_name": "Barista Oat Milk (Original, 1L)",
        "category": "Plant-Based Beverage",
        "confidence": 0.91,
        "description": "Demo sample: Creamy oat beverage carton, 1 liter, suitable for dairy-free shoppers.",
    },
    {
        "keywords": ["yogurt", "curd", "dairy"],
        "product_name": "Greek Low-Fat Plain Yogurt (400g)",
        "category": "Dairy & Refrigerated",
        "confidence": 0.89,
        "description": "Demo sample: Strained low-fat plain yogurt tub, high protein content.",
    },
    {
        "keywords": ["cereal", "oats", "granola", "breakfast"],
        "product_name": "Whole Grain Rolled Oats (500g)",
        "category": "Breakfast & Grains",
        "confidence": 0.92,
        "description": "Demo sample: Whole grain rolled oats pouch, rich in soluble dietary fiber.",
    },
    {
        "keywords": ["juice", "orange", "apple"],
        "product_name": "100% Cold-Pressed Orange Juice (500ml)",
        "category": "Juices & Beverages",
        "confidence": 0.88,
        "description": "Demo sample: Chilled citrus juice bottle with no added sugar.",
    },
]

class ModularVLMAdapter(VisionLanguageAdapter):
    """
    Modular Vision Language Model (VLM) Adapter.
    Supports Gemini Vision or OpenAI Vision APIs when backend API keys are configured.
    Falls back to a clearly labeled Demo Placeholder mode when credentials are absent
    and AI_MOCK_FALLBACK=True.
    """

    def _active_live_provider(self) -> Optional[str]:
        pref = (settings.VLM_PROVIDER or "auto").lower()
        if pref == "placeholder":
            return None
        if pref == "gemini" and settings.GEMINI_API_KEY:
            return "gemini"
        if pref == "openai" and settings.OPENAI_API_KEY:
            return "openai"
        if pref == "auto":
            if settings.GEMINI_API_KEY:
                return "gemini"
            if settings.OPENAI_API_KEY:
                return "openai"
        return None

    def is_available(self) -> bool:
        return self._active_live_provider() is not None

    def get_status_message(self) -> str:
        provider = self._active_live_provider()
        if provider == "gemini":
            return "Gemini Vision API configured."
        if provider == "openai":
            return "OpenAI Vision API configured."
        if settings.AI_MOCK_FALLBACK:
            return "No VLM API key configured. Clearly labeled Demo Placeholder mode active."
        return "No VLM API key configured and mock fallback is disabled."

    async def understand_product(
        self,
        image_bytes: bytes,
        content_type: str,
        filename: str = "capture.jpg",
        language: str = "en-US",
        yolo_hint: Optional[DetectionResult] = None,
        demo_scenario: Optional[str] = None,
    ) -> VLMUnderstandingResult:
        # Allow explicit testing of AI service failure regardless of mode
        if demo_scenario == "service_failure":
            raise VisionAdapterError(
                "AI Vision service is temporarily unreachable (simulated failure test).",
                status_code=503,
            )

        live_provider = self._active_live_provider()
        if live_provider == "gemini" and not demo_scenario:
            return await self._call_gemini(image_bytes, content_type, language, yolo_hint)
        if live_provider == "openai" and not demo_scenario:
            return await self._call_openai(image_bytes, content_type, language, yolo_hint)

        if not settings.AI_MOCK_FALLBACK:
            raise VisionAdapterError(
                "No Vision Language Model API key is configured on the server.",
                status_code=503,
            )

        return self._run_demo_placeholder(image_bytes, filename, language, yolo_hint, demo_scenario)

    async def _call_gemini(
        self,
        image_bytes: bytes,
        content_type: str,
        language: str,
        yolo_hint: Optional[DetectionResult],
    ) -> VLMUnderstandingResult:
        lang_hint = "Hindi" if "hi" in language.lower() else "English"
        yolo_context = (
            f" Trained detector hint: {yolo_hint.top_label} ({yolo_hint.top_confidence})."
            if yolo_hint and yolo_hint.available and yolo_hint.top_label
            else ""
        )
        prompt = (
            "You are assisting a blind or visually impaired shopper. Identify the retail product in this image. "
            "If no commercial retail product is clearly visible or the image is too blurry, mark is_supported_product=false "
            "or report low confidence honestly without guessing brands. "
            f"Respond strictly as JSON with keys: product_name (string or null), category (string or null), "
            f"confidence (number 0..1), is_supported_product (boolean), description (concise {lang_hint} description).{yolo_context}"
        )
        b64_img = base64.b64encode(image_bytes).decode("utf-8")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"
        headers = {"x-goog-api-key": settings.GEMINI_API_KEY, "Content-Type": "application/json"}
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": content_type, "data": b64_img}},
                    ]
                }
            ],
            "generationConfig": {"response_mime_type": "application/json"},
        }
        try:
            import httpx
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            return VLMUnderstandingResult(
                available=True,
                provider_name="gemini_vision",
                is_simulated=False,
                product_name=parsed.get("product_name"),
                category=parsed.get("category"),
                confidence=parsed.get("confidence"),
                description=parsed.get("description") or "No description returned by Vision Language Model.",
                is_supported_product=bool(parsed.get("is_supported_product", True)),
                status_message="Analyzed by Gemini Vision Language Model.",
            )
        except Exception as exc:
            code = getattr(getattr(exc, "response", None), "status_code", None)
            raise VisionAdapterError(
                f"Gemini Vision API call failed ({type(exc).__name__}, HTTP {code}).",
                status_code=503,
            )

    async def _call_openai(
        self,
        image_bytes: bytes,
        content_type: str,
        language: str,
        yolo_hint: Optional[DetectionResult],
    ) -> VLMUnderstandingResult:
        lang_hint = "Hindi" if "hi" in language.lower() else "English"
        yolo_context = (
            f" Trained detector hint: {yolo_hint.top_label} ({yolo_hint.top_confidence})."
            if yolo_hint and yolo_hint.available and yolo_hint.top_label
            else ""
        )
        b64_img = base64.b64encode(image_bytes).decode("utf-8")
        headers = {
            "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": "gpt-4o-mini",
            "response_format": {"type": "json_object"},
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": (
                                "Identify the grocery/retail product in this image for a visually impaired shopper. "
                                f"Return JSON: product_name, category, confidence (0..1), is_supported_product (bool), description ({lang_hint}).{yolo_context}"
                            ),
                        },
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:{content_type};base64,{b64_img}"},
                        },
                    ],
                }
            ],
        }
        try:
            import httpx
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
            text = data["choices"][0]["message"]["content"]
            parsed = json.loads(text)
            return VLMUnderstandingResult(
                available=True,
                provider_name="openai_vision",
                is_simulated=False,
                product_name=parsed.get("product_name"),
                category=parsed.get("category"),
                confidence=parsed.get("confidence"),
                description=parsed.get("description") or "No description returned by Vision Language Model.",
                is_supported_product=bool(parsed.get("is_supported_product", True)),
                status_message="Analyzed by OpenAI Vision Language Model.",
            )
        except Exception as exc:
            raise VisionAdapterError(f"OpenAI Vision API call failed: {exc}", status_code=503)

    def _run_demo_placeholder(
        self,
        image_bytes: bytes,
        filename: str,
        language: str,
        yolo_hint: Optional[DetectionResult],
        demo_scenario: Optional[str],
    ) -> VLMUnderstandingResult:
        name_lower = (filename or "").lower()
        is_hindi = "hi" in language.lower()

        # Explicit low-confidence simulation
        if demo_scenario == "low_confidence" or "blur" in name_lower or "low_conf" in name_lower:
            return VLMUnderstandingResult(
                available=False,
                provider_name="demo_placeholder",
                is_simulated=True,
                product_name="Beverage Carton (Uncertain Brand)",
                category="Beverages (Uncertain)",
                confidence=0.38,
                description=(
                    "डेमो मोड (कम विश्वास): छवि धुंधली या कम रोशनी वाली प्रतीत होती है। कृपया उत्पाद को कैमरे के करीब लाकर दोबारा स्कैन करें।"
                    if is_hindi
                    else "Demo mode (low confidence): Image visibility is unclear or lighting is low. Hold the product steady closer to the camera and scan again."
                ),
                is_supported_product=True,
                status_message="Demo placeholder simulated a low-confidence detection.",
            )

        # Explicit unsupported product simulation
        if demo_scenario == "unsupported" or "unknown" in name_lower or "unsupported" in name_lower:
            return VLMUnderstandingResult(
                available=False,
                provider_name="demo_placeholder",
                is_simulated=True,
                product_name=None,
                category="Unrecognized Item",
                confidence=0.22,
                description=(
                    "डेमो मोड: यह वस्तु समर्थित खुदरा उत्पाद डेटाबेस से मेल नहीं खाती या लेबल दिखाई नहीं दे रहा है।"
                    if is_hindi
                    else "Demo mode: No recognized commercial retail product detected in this image. Ensure the front label faces the camera or try the Smart Label Reader."
                ),
                is_supported_product=False,
                status_message="Demo placeholder simulated an unsupported/unrecognized object.",
            )

        # If a trained YOLO model provided a label, surface it transparently
        if yolo_hint and yolo_hint.available and yolo_hint.top_label:
            return VLMUnderstandingResult(
                available=False,
                provider_name="yolo_plus_demo_description",
                is_simulated=True,
                product_name=yolo_hint.top_label,
                category="Detected Retail Item",
                confidence=yolo_hint.top_confidence,
                description=(
                    f"Trained YOLO detected '{yolo_hint.top_label}'. Detailed VLM narrative is in demo mode because no VLM API key is configured."
                ),
                is_supported_product=True,
                status_message="Combined trained YOLO detection with demo description placeholder.",
            )

        # Deterministic selection from DEMO_CATALOG by filename keyword or image digest
        matched = None
        for item in DEMO_CATALOG:
            if any(kw in name_lower for kw in item["keywords"]):
                matched = item
                break

        if matched is None:
            digest = hashlib.sha256(image_bytes).digest()
            matched = DEMO_CATALOG[digest[0] % len(DEMO_CATALOG)]

        desc = matched["description"]
        if is_hindi:
            desc = f"डेमो नमूना: {matched['product_name']} ({matched['category']})। वास्तविक AI मॉडल कुंजी कॉन्फ़िगर न होने के कारण यह एक सिम्युलेटेड डेमो परिणाम है।"

        return VLMUnderstandingResult(
            available=False,
            provider_name="demo_placeholder",
            is_simulated=True,
            product_name=matched["product_name"],
            category=matched["category"],
            confidence=matched["confidence"],
            description=desc,
            is_supported_product=True,
            status_message="Simulated demo product returned (no trained YOLO weights or VLM API key configured).",
        )
