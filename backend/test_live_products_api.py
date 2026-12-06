import urllib.request
import urllib.error
import urllib.parse
import json

BASE_URL = "http://localhost:8000/api/v1/products"

def get_json(url):
    try:
        with urllib.request.urlopen(url) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"detail": raw}

def post_json(url, data):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"detail": raw}

def run_live_products_tests():
    print("=== RUNNING LIVE HTTP PRODUCT SEARCH & COMPARISON API TESTS ===")

    # 1. Text search
    st, res_text = get_json(f"{BASE_URL}/search?q=almond&mode=text")
    assert st == 200 and res_text["total"] >= 1, f"Text search fail: {st} {res_text}"
    almond_id = res_text["results"][0]["id"]
    print(f"[PASS] HTTP GET /products/search?q=almond (200 OK, {res_text['total']} result)")

    # 2. Voice search
    vq = urllib.parse.quote("Find low-fat milk.")
    st, res_voice = get_json(f"{BASE_URL}/search?q={vq}&mode=voice")
    assert st == 200 and res_voice["total"] >= 1 and res_voice["search_mode"] == "voice"
    print("[PASS] HTTP GET /products/search voice mode (200 OK)")

    # 3. No-result search
    st, res_empty = get_json(f"{BASE_URL}/search?q=nonexistent_item_xyz")
    assert st == 200 and res_empty["total"] == 0 and res_empty["empty_message"] is not None
    print("[PASS] HTTP GET /products/search no-result handling (200 OK)")

    # 4. Product detail loading & 404
    st, detail = get_json(f"{BASE_URL}/{almond_id}")
    assert st == 200 and detail["id"] == almond_id and detail["price"] == "$3.49"
    print(f"[PASS] HTTP GET /products/{almond_id} detail loading (200 OK)")

    st404, _ = get_json(f"{BASE_URL}/999999")
    assert st404 == 404
    print("[PASS] HTTP GET /products/999999 not found (404)")

    # Fetch catalog to get IDs for oat milk, yogurt, and coffee
    _, all_res = get_json(f"{BASE_URL}/search?q=")
    by_name = {p["product_name"]: p["id"] for p in all_res["results"]}

    # 5. Normalized unit-compatible comparison (240ml vs 200ml)
    st, comp_norm = post_json(f"{BASE_URL}/compare", {
        "product_a_id": by_name["Organic Unsweetened Almond Milk"],
        "product_b_id": by_name["Barista Oat Milk Original"],
        "language": "en-US"
    })
    assert st == 200 and comp_norm["nutritional_comparison"]["compatible"] is True and comp_norm["nutritional_comparison"]["normalized"] is True
    assert comp_norm["price_comparison"]["comparable"] is True and comp_norm["spoken_summary"]
    print("[PASS] HTTP POST /products/compare unit-normalized comparison & spoken summary (200 OK)")

    # 6. Incompatible unit comparison (240ml vs 100g)
    st, comp_incompat = post_json(f"{BASE_URL}/compare", {
        "product_a_id": by_name["Organic Unsweetened Almond Milk"],
        "product_b_id": by_name["Greek Low-Fat Plain Yogurt"],
        "language": "en-US"
    })
    assert st == 200 and comp_incompat["nutritional_comparison"]["compatible"] is False
    print("[PASS] HTTP POST /products/compare incompatible unit guard (200 OK)")

    # 7. Missing data comparison
    st, comp_miss = post_json(f"{BASE_URL}/compare", {
        "product_a_id": by_name["Organic Unsweetened Almond Milk"],
        "product_b_id": by_name["Artisan Roasted Coffee Beans"],
        "language": "hi-IN"
    })
    assert st == 200 and comp_miss["price_comparison"]["comparable"] is False and len(comp_miss["missing_data_notes"]) >= 2
    assert comp_miss["detected_language"] == "hi-IN"
    print("[PASS] HTTP POST /products/compare missing data handling + Hindi summary (200 OK)")

    # 8. Same product comparison rejected (400)
    st400, _ = post_json(f"{BASE_URL}/compare", {
        "product_a_id": almond_id,
        "product_b_id": almond_id,
        "language": "en-US"
    })
    assert st400 == 400
    print("[PASS] HTTP POST /products/compare duplicate product rejection (400 Bad Request)")

    print("\nALL 9 LIVE HTTP PRODUCT SEARCH & COMPARISON TESTS PASSED!")

if __name__ == "__main__":
    run_live_products_tests()
