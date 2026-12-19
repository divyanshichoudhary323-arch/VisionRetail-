import base64
import hashlib
import io
import os
import re
import shutil
from typing import Optional

from backend.app.core.config import settings
from backend.app.services.ocr.base import OCRAdapterError, OCRExtractionResult, OCRProviderAdapter

DEMO_OCR_SAMPLES = {
    "full_label": (
        "Organic Unsweetened Almond Milk\n"
        "Ingredients: Filtered Water, Organic Almonds (2.5%), Sea Salt, Calcium Carbonate, Sunflower Lecithin.\n"
        "Allergen Warning: Contains Tree Nuts (Almonds).\n"
        "Nutrition Facts\n"
        "Serving Size: 240ml\n"
        "Calories: 30 kcal\n"
        "Total Fat: 2.5g\n"
        "Carbohydrates: 1g\n"
        "Sugar: 0g\n"
        "Protein: 1g\n"
        "Sodium: 150mg\n"
        "Mfg Date: 10/10/2026\n"
        "Best Before: 18/06/2027\n"
        "MRP: $3.49\n"
        "Barcode: 8901491101837"
    ),
    "expired_product": (
        "Classic Greek Plain Yogurt 400g\n"
        "Ingredients: Pasteurized Milk, Live Active Cultures.\n"
        "Contains: Milk.\n"
        "Nutrition Facts\n"
        "Serving Size: 100g\n"
        "Calories: 59 kcal\n"
        "Protein: 10g\n"
        "Sugar: 3.2g\n"
        "Mfg Date: 01/09/2026\n"
        "Expiry Date: 15/10/2026\n"
        "Price: $2.79"
    ),
    "near_expiry": (
        "Whole Wheat Multigrain Bread\n"
        "Ingredients: Whole Wheat Flour, Water, Yeast, Honey, Salt, Sesame Seeds.\n"
        "Allergen Info: Contains Wheat, Gluten, Sesame.\n"
        "Nutrition Facts\n"
        "Calories: 110 kcal\n"
        "Protein: 4g\n"
        "Fiber: 3g\n"
        "Mfg Date: 25/11/2026\n"
        "Use By: 12/12/2026\n"
        "MRP: ₹55.00\n"
        "EAN: 8901234567893"
    ),
    "missing_fields": (
        "Artisan Roasted Coffee Beans\n"
        "Net Weight: 250g\n"
        "Roasted 100% Arabica Beans."
    ),
    "poor_quality": "x#?  .. 9a  unreadable blur .. %",
}

class ModularOCRAdapter(OCRProviderAdapter):
    """
    Modular OCR Provider Adapter.
    Supports:
    1. Gemini Vision label reading when GEMINI_API_KEY is configured (falls back to Tesseract on failure).
    2. Local Tesseract OCR (pytesseract + tesseract binary) when installed.
    3. Cloud OCR.space API when OCR_API_KEY is configured.
    4. Clearly labeled Demo OCR Fallback when no engine/key is configured and AI_MOCK_FALLBACK=True.
    """

    def _has_tesseract(self) -> bool:
        try:
            import importlib.util
            if importlib.util.find_spec("pytesseract") is None:
                return False
            if settings.TESSERACT_CMD and os.path.isfile(settings.TESSERACT_CMD):
                return True
            return shutil.which("tesseract") is not None
        except Exception:
            return False

    def _active_live_provider(self) -> Optional[str]:
        pref = (settings.OCR_PROVIDER or "auto").lower()
        if pref == "placeholder":
            return None
        if pref == "gemini" and settings.GEMINI_API_KEY:
            return "gemini"
        if pref == "tesseract" and self._has_tesseract():
            return "tesseract"
        if pref == "ocr_space" and settings.OCR_API_KEY:
            return "ocr_space"
        if pref == "auto":
            if settings.OCR_API_KEY:
                return "ocr_space"
            if settings.GEMINI_API_KEY:
                return "gemini"
            if self._has_tesseract():
                return "tesseract"
        return None

    def is_available(self) -> bool:
        return self._active_live_provider() is not None

    def get_active_provider_name(self) -> str:
        return self._active_live_provider() or "demo_ocr_placeholder"

    def get_status_message(self) -> str:
        live = self._active_live_provider()
        if live == "gemini":
            return "Gemini Vision label reader ready (Tesseract fallback)."
        if live == "ocr_space":
            return "Cloud OCR API configured."
        if live == "tesseract":
            return "Local Tesseract OCR engine ready."
        if settings.AI_MOCK_FALLBACK:
            return "No live OCR engine or API key configured. Clearly labeled Demo OCR Placeholder mode active."
        return "No live OCR provider configured and mock fallback is disabled."

    async def extract_text(
        self,
        image_bytes: bytes,
        content_type: str,
        filename: str = "label.jpg",
        demo_scenario: Optional[str] = None,
    ) -> OCRExtractionResult:
        if demo_scenario == "service_failure":
            raise OCRAdapterError(
                "OCR service is temporarily unavailable (simulated failure test).",
                status_code=503,
            )

        live = self._active_live_provider()

        if demo_scenario:
            if not settings.AI_MOCK_FALLBACK:
                raise OCRAdapterError(
                    "Demo scenarios require AI_MOCK_FALLBACK=True.",
                    status_code=503,
                )
            return self._run_demo_ocr(image_bytes, filename, demo_scenario)

        if live in ("gemini", "tesseract"):
            primary = live
            secondary = "tesseract" if primary == "gemini" else "gemini"

            secondary_available = (
                self._has_tesseract()
                if secondary == "tesseract"
                else bool(settings.GEMINI_API_KEY)
            )

            def quality_score(result: OCRExtractionResult) -> int:
                return sum(1 for char in result.raw_text if char.isalnum())

            async def run_provider(provider: str) -> OCRExtractionResult:
                if provider == "gemini":
                    return await self._call_gemini_ocr(image_bytes, content_type)
                return self._call_tesseract(image_bytes)

            primary_result = None
            primary_error = None

            try:
                primary_result = await run_provider(primary)
                if (
                    primary == "gemini"
                    and primary_result.poor_quality
                    and primary_result.framing_hint is not None
                ):
                    return primary_result
                if not primary_result.poor_quality:
                    return primary_result
            except OCRAdapterError as exc:
                primary_error = exc

            if secondary_available:
                try:
                    secondary_result = await run_provider(secondary)

                    if not secondary_result.poor_quality:
                        return secondary_result

                    if primary_result is None:
                        return secondary_result

                    best_result = max(
                        [primary_result, secondary_result],
                        key=quality_score,
                    )
                    best_result.poor_quality = True
                    best_result.quality_message = (
                        "Both OCR engines extracted very little readable text. "
                        "Please capture the label closer, steadily, and in good lighting."
                    )
                    return best_result

                except OCRAdapterError:
                    if primary_result is not None:
                        return primary_result

                    raise OCRAdapterError(
                        "Both Gemini and Tesseract failed to read this label. "
                        f"Primary provider error: {primary_error.message if primary_error else 'Unknown error'}",
                        status_code=503,
                    )

            if primary_result is not None:
                return primary_result

            raise primary_error or OCRAdapterError(
                "No available OCR provider could process this image.",
                status_code=503,
            )

        if live == "ocr_space":
            return await self._call_ocr_space(image_bytes, content_type, filename)

        if not settings.AI_MOCK_FALLBACK:
            raise OCRAdapterError(
                "No OCR engine or OCR_API_KEY is configured on the server.",
                status_code=503,
            )

        return self._run_demo_ocr(image_bytes, filename, demo_scenario)


    async def _call_gemini_ocr(self, image_bytes: bytes, content_type: str) -> OCRExtractionResult:
        prompt = (
            "You are reading a product label for a blind shopper. Transcribe ALL printed text visible on the "
            "product packaging exactly as written, including small print, barcode numbers, prices (MRP), "
            "manufacturing or packing dates, expiry or best-before dates, net quantity and ingredient lists. "
            "Put the product name and brand on the first line. Keep each item on its own line and keep labels "
            "such as MRP, Mfg, Expiry, Best Before and Ingredients exactly as printed. "
            "Do not guess, translate, summarize or add anything. If a word or number is unreadable, skip it. "
            "When a label shows both an MRP and a unit price (for example per ml or per gram), write both on "
            "separate lines with their printed labels. Write barcode numbers as printed; if a barcode number is "
            "printed under the bars and every digit is readable, also write it again on its own line as "
            "'Barcode: ' followed by the digits with no spaces. If any digit is unreadable, do not write that "
            "number at all. "
            "After all the text, add one last line that starts with FRAMING: followed by exactly one word from "
            "this list. This line is advice about the picture, not label text. GOOD = the label is fully visible "
            "and readable. MOVE_LEFT = the printed details are cut off at, or sit mostly at, the left side of "
            "the picture, so the package should move toward the left of the picture. MOVE_RIGHT, MOVE_UP and "
            "MOVE_DOWN work the same way for right, top and bottom. CLOSER = the text is too small to read. "
            "FARTHER = the package is too close, so the picture is out of focus or the text is cut off on several "
            "sides. TILT = glare or a steep angle hides the text. TURN_OVER = only the front of the package is "
            "visible and there are no dates, price or ingredients. DARK = too dark to read. NO_LABEL = no package "
            "or label is visible. "
            "If there is no readable text at all, reply exactly: NO_READABLE_TEXT"
        )
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"
        headers = {"x-goog-api-key": settings.GEMINI_API_KEY, "Content-Type": "application/json"}
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": content_type, "data": base64.b64encode(image_bytes).decode("utf-8")}},
                    ]
                }
            ],
            "generationConfig": {"temperature": 0},
        }
        try:
            import httpx
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except Exception as exc:
            code = getattr(getattr(exc, "response", None), "status_code", None)
            raise OCRAdapterError(
                f"Gemini label reading failed ({type(exc).__name__}, HTTP {code}).",
                status_code=503,
            )

        if text.startswith("```"):
            text = text.strip("`").strip()
        m = re.search(r"(?im)^[\s*#>\-]*FRAMING\s*:\s*\**\s*([A-Z_]+)", text)
        hint = m.group(1).upper() if m else None
        allowed = {
            "GOOD", "MOVE_LEFT", "MOVE_RIGHT", "MOVE_UP", "MOVE_DOWN",
            "CLOSER", "FARTHER", "TILT", "TURN_OVER", "DARK", "NO_LABEL",
        }
        if hint not in allowed:
            hint = None
        text = re.sub(r"(?im)^[\s*#>\-]*FRAMING\s*:.*$", "", text).strip()
        if text.upper().startswith("NO_READABLE_TEXT"):
            text = ""
        poor = len(text) < 15
        return OCRExtractionResult(
            raw_text=text,
            provider_name="gemini_vision_ocr",
            is_simulated=False,
            poor_quality=poor,
            quality_message=(
                "No readable label text was found. Hold the label closer, steady, and in good light."
                if poor
                else None
            ),
            status_message="Read label text using Gemini Vision.",
            framing_hint=hint,
        )

    def _call_tesseract(self, image_bytes: bytes) -> OCRExtractionResult:
        try:
            import pytesseract  # type: ignore
            from PIL import Image  # type: ignore

            if settings.TESSERACT_CMD:
                pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD

            image = Image.open(io.BytesIO(image_bytes))
            text = pytesseract.image_to_string(image) or ""
            poor = len(text.strip()) < 15
            return OCRExtractionResult(
                raw_text=text.strip(),
                provider_name="tesseract_ocr",
                is_simulated=False,
                poor_quality=poor,
                quality_message=(
                    "Extracted very little readable text. Image may be blurry or poorly lit."
                    if poor
                    else None
                ),
                status_message="Extracted text using local Tesseract OCR.",
            )
        except Exception as exc:
            raise OCRAdapterError(f"Tesseract OCR processing failed: {exc}", status_code=503)

    async def _call_ocr_space(
        self, image_bytes: bytes, content_type: str, filename: str
    ) -> OCRExtractionResult:
        try:
            import httpx
            b64_data = f"data:{content_type};base64,{base64.b64encode(image_bytes).decode('utf-8')}"
            payload = {
                "apikey": settings.OCR_API_KEY,
                "base64Image": b64_data,
                "OCREngine": "2",
                "scale": "true",
            }
            async with httpx.AsyncClient(timeout=25.0) as client:
                resp = await client.post("https://api.ocr.space/parse/image", data=payload)
                resp.raise_for_status()
                data = resp.json()

            if data.get("IsErroredOnProcessing"):
                err_msg = data.get("ErrorMessage") or "Cloud OCR reported processing error."
                raise OCRAdapterError(str(err_msg), status_code=503)

            parsed_results = data.get("ParsedResults") or []
            raw_text = "\n".join(r.get("ParsedText", "") for r in parsed_results).strip()
            poor = len(raw_text) < 15
            return OCRExtractionResult(
                raw_text=raw_text,
                provider_name="ocr_space_api",
                is_simulated=False,
                poor_quality=poor,
                quality_message=(
                    "Very little readable text detected. Try capturing closer under brighter light."
                    if poor
                    else None
                ),
                status_message="Extracted text using Cloud OCR API.",
            )
        except OCRAdapterError:
            raise
        except Exception as exc:
            raise OCRAdapterError(f"Cloud OCR API call failed: {exc}", status_code=503)

    def _run_demo_ocr(
        self, image_bytes: bytes, filename: str, demo_scenario: Optional[str]
    ) -> OCRExtractionResult:
        fname = (filename or "").lower()

        if demo_scenario and demo_scenario in DEMO_OCR_SAMPLES:
            key = demo_scenario
        elif "blur" in fname or "poor" in fname:
            key = "poor_quality"
        elif "expired" in fname or "yogurt" in fname:
            key = "expired_product"
        elif "bread" in fname or "near" in fname:
            key = "near_expiry"
        elif "missing" in fname or "partial" in fname or "coffee" in fname:
            key = "missing_fields"
        elif "almond" in fname or "milk" in fname:
            key = "full_label"
        else:
            keys = ["full_label", "expired_product", "near_expiry", "missing_fields"]
            digest = hashlib.sha256(image_bytes).digest()
            key = keys[digest[0] % len(keys)]

        raw_text = DEMO_OCR_SAMPLES[key]
        is_poor = key == "poor_quality"
        return OCRExtractionResult(
            raw_text=raw_text,
            provider_name="demo_ocr_placeholder",
            is_simulated=True,
            poor_quality=is_poor,
            quality_message=(
                "Demo poor image quality: Unable to extract clear label text. Hold the package steady in good lighting and scan again."
                if is_poor
                else None
            ),
            status_message="Simulated demo OCR text returned (no live OCR engine or API key configured).",
        )
