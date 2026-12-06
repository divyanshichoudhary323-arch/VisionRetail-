import os
import sys

# Set PYTHONPATH
sys.path.insert(0, os.path.abspath("."))

from backend.app.schemas.voice import VoiceCommandRequest
from backend.app.services.voice_service import voice_processor
from backend.app.api.v1.endpoints.voice import process_voice_command, get_supported_languages, get_example_commands

def run_voice_tests():
    print("=== STARTING BACKEND VOICE ASSISTANT TEST SUITE ===")
    passed = 0
    failed = 0

    def assert_test(condition, name):
        nonlocal passed, failed
        if condition:
            print(f"[PASS] {name}")
            passed += 1
        else:
            print(f"[FAIL] {name}")
            failed += 1

    # 1. English: Identify product
    req_en_identify = VoiceCommandRequest(command="Identify this product.", language="en-US")
    res_en_identify = process_voice_command(req_en_identify)
    assert_test(res_en_identify.intent == "identify_product", "English: Identify product intent")
    assert_test("Almond Milk" in res_en_identify.spoken_response, "English: Identify spoken response content")

    # 2. English: Read ingredients
    req_en_ingr = VoiceCommandRequest(command="Read the ingredients.", language="en-US")
    res_en_ingr = process_voice_command(req_en_ingr)
    assert_test(res_en_ingr.intent == "read_ingredients", "English: Read ingredients intent")
    assert_test("almonds" in res_en_ingr.spoken_response.lower(), "English: Read ingredients spoken response")

    # 3. English: Expiry date
    req_en_exp = VoiceCommandRequest(command="Tell me the expiry date.", language="en-US")
    res_en_exp = process_voice_command(req_en_exp)
    assert_test(res_en_exp.intent == "check_expiry", "English: Check expiry intent")
    assert_test("2026" in res_en_exp.spoken_response, "English: Expiry date spoken response")

    # 4. English: Find product
    req_en_find = VoiceCommandRequest(command="Find low-fat milk.", language="en-US")
    res_en_find = process_voice_command(req_en_find)
    assert_test(res_en_find.intent == "find_product", "English: Find product intent")
    assert_test("low-fat milk" in res_en_find.spoken_response.lower(), "English: Search query spoken response")

    # 5. English: Compare products
    req_en_comp = VoiceCommandRequest(command="Compare these two products.", language="en-US")
    res_en_comp = process_voice_command(req_en_comp)
    assert_test(res_en_comp.intent == "compare_products", "English: Compare products intent")
    assert_test("comparison" in res_en_comp.spoken_response.lower(), "English: Comparison summary spoken response")

    # 6. Hindi: Identify product (इस उत्पाद को पहचानें)
    req_hi_identify = VoiceCommandRequest(command="इस उत्पाद को पहचानें।", language="hi-IN")
    res_hi_identify = process_voice_command(req_hi_identify)
    assert_test(res_hi_identify.intent == "identify_product", "Hindi: Identify product intent")
    assert_test(res_hi_identify.detected_language == "hi-IN", "Hindi: Detected language hi-IN")

    # 7. Hindi: Read ingredients (सामग्री पढ़ें)
    req_hi_ingr = VoiceCommandRequest(command="सामग्री पढ़ें।", language="hi-IN")
    res_hi_ingr = process_voice_command(req_hi_ingr)
    assert_test(res_hi_ingr.intent == "read_ingredients", "Hindi: Read ingredients intent")
    assert_test("सामग्री" in res_hi_ingr.spoken_response, "Hindi: Ingredients spoken response")

    # 8. Hindi: Expiry date (समाप्ति तिथि बताएं)
    req_hi_exp = VoiceCommandRequest(command="समाप्ति तिथि बताएं।", language="hi-IN")
    res_hi_exp = process_voice_command(req_hi_exp)
    assert_test(res_hi_exp.intent == "check_expiry", "Hindi: Check expiry intent")
    assert_test("समाप्ति तिथि" in res_hi_exp.spoken_response, "Hindi: Expiry date spoken response")

    # 9. Hindi: Find product (कम वसा वाला दूध खोजें)
    req_hi_find = VoiceCommandRequest(command="कम वसा वाला दूध खोजें।", language="hi-IN")
    res_hi_find = process_voice_command(req_hi_find)
    assert_test(res_hi_find.intent == "find_product", "Hindi: Find product intent")

    # 10. Hindi: Compare products (इन दो उत्पादों की तुलना करें)
    req_hi_comp = VoiceCommandRequest(command="इन दो उत्पादों की तुलना करें।", language="hi-IN")
    res_hi_comp = process_voice_command(req_hi_comp)
    assert_test(res_hi_comp.intent == "compare_products", "Hindi: Compare products intent")

    # 11. Supported languages list
    languages = get_supported_languages()
    assert_test(len(languages) >= 2 and any(l.code == "hi-IN" for l in languages), "Supported languages endpoint includes Hindi & English")

    # 12. Example commands list
    examples = get_example_commands()
    assert_test(len(examples) >= 5, "Example commands endpoint returns 5 core shopping scenarios")

    print(f"\nBACKEND VOICE TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    run_voice_tests()
