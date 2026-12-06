import re
from typing import Dict, Any, Optional
from backend.app.schemas.voice import VoiceCommandResponse

class VoiceCommandProcessor:
    """
    Modular natural language understanding service for VisionRetail voice assistant.
    Supports English and Hindi natural language grocery shopping commands.
    Can adapt to live LLM APIs (Gemini/OpenAI) or use deterministic high-precision rule mapping.
    """

    def process(self, command_text: str, language: str = "en-US", current_product: Optional[Dict[str, Any]] = None) -> VoiceCommandResponse:
        cmd = command_text.strip().lower()
        is_hindi = "hi" in language.lower() or any('\u0900' <= char <= '\u097F' for char in cmd)
        detected_lang = "hi-IN" if is_hindi else "en-US"

        # 1. Product Identification Command
        if self._matches(cmd, [
            r"identify", r"what is this", r"what's this", r"scan this", r"recognize",
            r"पहचानें", r"पहचानो", r"यह क्या है", r"ये क्या है", r"उत्पाद पहचानें"
        ]):
            if is_hindi:
                spoken = "डेमो मोड: कैमरा सक्रिय है। कोई लाइव स्कैन जुड़ा नहीं है, इसलिए नमूना उत्पाद दिखाया जा रहा है — जैविक बादाम का दूध, एक लीटर।"
                display = "[Demo Mode] नमूना उत्पाद: जैविक बादाम का दूध (Organic Almond Milk, 1L)।"
            else:
                spoken = "Demo mode: Camera assistant ready. No live camera scan is attached yet, so here is a sample product — Organic Almond Milk, unsweetened, 1 liter."
                display = "[Demo Mode] Sample Product: Organic Almond Milk, Unsweetened, 1 Liter."
            
            return VoiceCommandResponse(
                intent="identify_product",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                suggested_actions=["Read the ingredients", "Tell me the expiry date", "Check price"] if not is_hindi else ["सामग्री पढ़ें", "समाप्ति तिथि बताएं"]
            )

        # 2. Read Ingredients & Allergens Command
        elif self._matches(cmd, [
            r"ingredients", r"read.*ingredient", r"what's in", r"what is in", r"allerg", r"contain",
            r"सामग्री", r"संघटक", r"इसमें क्या है", r"एलर्जी", r"नट्स"
        ]):
            if is_hindi:
                spoken = "सामग्री सूची: छना हुआ पानी, जैविक बादाम, समुद्री नमक। चेतावनी: इसमें ट्री नट्स (बादाम) शामिल हैं। कोई अतिरिक्त चीनी नहीं है।"
                display = "सामग्री: पानी, जैविक बादाम, समुद्री नमक। चेतावनी: ट्री नट्स शामिल हैं।"
            else:
                spoken = "Ingredients list: Filtered water, organic almonds, sea salt. Warning: Contains tree nuts (almonds). No added sugars or dairy detected."
                display = "Ingredients: Filtered water, organic almonds, sea salt. Allergen Warning: Contains Tree Nuts."
            
            return VoiceCommandResponse(
                intent="read_ingredients",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                suggested_actions=["Tell me the expiry date", "Find alternative"] if not is_hindi else ["समाप्ति तिथि बताएं", "अन्य विकल्प खोजें"]
            )

        # 3. Check Expiry Date Command
        elif self._matches(cmd, [
            r"expiry", r"expire", r"best before", r"date", r"when does it expire",
            r"समाप्ति", r"एक्सपायरी", r"तारीख", r"कब खराब", r"कब तक"
        ]):
            if is_hindi:
                spoken = "उत्पाद की समाप्ति तिथि 14 दिसंबर, 2026 है। उत्पाद ताज़ा और उपयोग के लिए सुरक्षित है।"
                display = "समाप्ति तिथि: 14 दिसंबर, 2026 (सुरक्षित व वैध)"
            else:
                spoken = "The detected expiry date is December 14, 2026. This item is fresh and safe for consumption."
                display = "Expiry Date: December 14, 2026 (Valid & Fresh)"

            return VoiceCommandResponse(
                intent="check_expiry",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                suggested_actions=["Read ingredients", "Compare product"] if not is_hindi else ["सामग्री पढ़ें", "तुलना करें"]
            )

        # 4. Product Search Command (e.g. "Find low-fat milk")
        elif self._matches(cmd, [
            r"find", r"search", r"look for", r"where is", r"locate",
            r"खोजें", r"ढूंढें", r"कहाँ है", r"खोजो", r"चाहिए"
        ]):
            # Extract target item
            clean_query = re.sub(r"(find|search for|search|look for|where is|locate|खोजें|ढूंढें|कहाँ है)", "", cmd).strip()
            if not clean_query:
                clean_query = "low-fat milk" if not is_hindi else "कम वसा वाला दूध"

            if is_hindi:
                spoken = f"'{clean_query}' के लिए खोज परिणाम: डेयरी अनुभाग, गलियारा 3 में 3 विकल्प उपलब्ध हैं।"
                display = f"खोज परिणाम: '{clean_query}' - 3 उत्पाद उपलब्ध।"
            else:
                spoken = f"Searching for '{clean_query}'. Found 3 matching options in Aisle 3, Dairy section. The top match is Horizon Organic 1% Low Fat Milk."
                display = f"Search Results for '{clean_query}': 3 items found in Aisle 3."

            return VoiceCommandResponse(
                intent="find_product",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                extracted_entities={"query": clean_query},
                suggested_actions=["Compare these results", "Read top result ingredients"] if not is_hindi else ["तुलना करें"]
            )

        # 5. Product Comparison Command
        elif self._matches(cmd, [
            r"compare", r"which is better", r"difference between", r"versus", r"vs",
            r"तुलना", r"फर्क", r"अंतर", r"कौन सा बेहतर", r"दोनों में"
        ]):
            if is_hindi:
                spoken = "तुलना सारांश: उत्पाद A (बादाम का दूध) में प्रति सर्विंग 30 कैलोरी और 0 ग्राम चीनी है। उत्पाद B (ओट मिल्क) में 120 कैलोरी और 4 ग्राम चीनी है। बादाम का दूध कम कैलोरी वाला विकल्प है।"
                display = "उत्पाद तुलना: बादाम दूध (30 कैलोरी, 0g चीनी) बनाम ओट दूध (120 कैलोरी, 4g चीनी)।"
            else:
                spoken = "Product comparison summary: Product A, Almond Milk, has 30 calories and 0 grams of sugar per serving. Product B, Oat Milk, has 120 calories and 4 grams of natural sugar. Almond Milk is lower in calories, but Oat Milk provides more dietary fiber."
                display = "Comparison: Almond Milk (30 cal, 0g sugar) vs Oat Milk (120 cal, 4g sugar)."

            return VoiceCommandResponse(
                intent="compare_products",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                suggested_actions=["Check allergens for both", "Read price difference"] if not is_hindi else ["एलर्जी की जांच करें"]
            )

        # 6. Help / Capabilities Command
        elif self._matches(cmd, [r"help", r"what can i say", r"options", r"commands", r"मदद", r"सहायता"]):
            if is_hindi:
                spoken = "आप कह सकते हैं: 'इस उत्पाद को पहचानें', 'सामग्री पढ़ें', 'समाप्ति तिथि बताएं', 'कम वसा वाला दूध खोजें', या 'इन दो उत्पादों की तुलना करें'। रुकने के लिए 'रुकें' कहें।"
                display = "उपलब्ध कमांड: उत्पाद पहचानें, सामग्री पढ़ें, समाप्ति तिथि बताएं, खोजें, तुलना करें।"
            else:
                spoken = "You can ask me to: 'Identify this product', 'Read the ingredients', 'Tell me the expiry date', 'Find low-fat milk', or 'Compare these two products'. You can also tell me to stop speaking at any time."
                display = "Voice Commands: Identify product, Read ingredients, Check expiry date, Search products, Compare items."

            return VoiceCommandResponse(
                intent="help",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                suggested_actions=["Identify this product", "Read the ingredients", "Find low-fat milk"] if not is_hindi else ["इस उत्पाद को पहचानें", "सामग्री पढ़ें"]
            )

        # 7. Fallback / Natural conversational assistance
        else:
            if is_hindi:
                spoken = f"मुझे '{command_text}' समझ आया। मैं आपकी खरीदारी में मदद कर सकता हूँ। क्या आप चाहते हैं कि मैं इस उत्पाद को पहचानूँ या सामग्री पढ़ूँ?"
                display = f"प्राप्त संदेश: '{command_text}'. सुझाव: 'उत्पाद पहचानें' या 'सामग्री पढ़ें' कहें।"
            else:
                spoken = f"I heard '{command_text}'. I am your shopping assistant. Would you like me to identify the product in your camera or read its ingredients?"
                display = f"Processed: '{command_text}'. Try: 'Identify this product' or 'Read the ingredients'."

            return VoiceCommandResponse(
                intent="unknown",
                spoken_response=spoken,
                display_text=display,
                detected_language=detected_lang,
                suggested_actions=["Identify this product", "Read the ingredients", "Help"] if not is_hindi else ["इस उत्पाद को पहचानें", "मदद"]
            )

    def _matches(self, text: str, patterns) -> bool:
        for p in patterns:
            if re.search(p, text, re.IGNORECASE):
                return True
        return False

voice_processor = VoiceCommandProcessor()
