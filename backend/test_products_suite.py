import os
import sys
from fastapi import HTTPException

sys.path.insert(0, os.path.abspath("."))

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.models import user, product  # noqa: F401
from backend.app.schemas.products import CompareProductsRequest, ProductDetail
from backend.app.services.products.product_repository import search_products, get_product_by_id
from backend.app.services.products.comparison_service import compare_two_products
from backend.app.api.v1.endpoints.products import search_product_catalog, get_product_detail, compare_products

def run_products_tests():
    print("=== STARTING BACKEND PRODUCT SEARCH & COMPARISON TEST SUITE ===")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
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

    try:
        # 1. Text search
        res_text = search_product_catalog(q="almond", category=None, mode="text", db=db)
        assert_test(res_text.total >= 1 and any("Almond" in p.product_name for p in res_text.results),
                    "Search by text ('almond') returns matching product")

        # 2. Voice search (strips filler phrase 'find')
        res_voice = search_product_catalog(q="Find low-fat milk.", category=None, mode="voice", db=db)
        assert_test(res_voice.search_mode == "voice" and res_voice.total >= 1 and any("Low-Fat" in p.product_name for p in res_voice.results),
                    "Search by voice ('Find low-fat milk.') strips filler and matches product")

        # 3. No-result handling
        res_empty = search_product_catalog(q="xyznonexistentproduct999", category=None, mode="text", db=db)
        assert_test(res_empty.total == 0 and res_empty.empty_message is not None,
                    "No-result search returns 0 items and clear empty_message")

        # 4. Product detail loading & 404
        all_items = search_products(db=db, query="")
        assert_test(len(all_items) >= 5, "Seeded sample scanned products available for search/comparison")
        by_name = {p.product_name: p for p in all_items}

        almond = get_product_detail(by_name["Organic Unsweetened Almond Milk"].id, db=db)
        assert_test(almond.price == "₹3.49" and "Tree Nuts (Almonds)" in almond.allergens,
                    "Product detail endpoint loads complete product metadata")

        not_found_caught = False
        try:
            get_product_detail(999999, db=db)
        except HTTPException as exc:
            not_found_caught = exc.status_code == 404
        assert_test(not_found_caught, "Nonexistent product ID raises HTTP 404")

        # 5. Same serving size comparison (240ml vs 240ml)
        dairy_milk = by_name["Horizon Low-Fat Milk 1%"]
        comp_same = compare_products(
            CompareProductsRequest(product_a_id=almond.id, product_b_id=dairy_milk.id, language="en-US"),
            db=db,
        )
        assert_test(
            comp_same.nutritional_comparison.compatible is True
            and comp_same.nutritional_comparison.normalized is False
            and comp_same.price_comparison.comparable is True
            and comp_same.price_comparison.cheaper_product == almond.product_name,
            "Same serving size (240ml vs 240ml) compares directly and identifies cheaper item accurately"
        )

        # 6. Compatible different serving sizes -> normalized per 100ml (240ml vs 200ml)
        oat_milk = by_name["Barista Oat Milk Original"]
        comp_norm = compare_products(
            CompareProductsRequest(product_a_id=almond.id, product_b_id=oat_milk.id, language="en-US"),
            db=db,
        )
        cal_row = next(r for r in comp_norm.nutritional_comparison.rows if r.nutrient == "Calories")
        assert_test(
            comp_norm.nutritional_comparison.compatible is True
            and comp_norm.nutritional_comparison.normalized is True
            and cal_row.normalized_a == "12.5 kcal"
            and cal_row.normalized_b == "50 kcal",
            "Compatible different serving sizes (240ml vs 200ml) normalize accurately to per 100ml"
        )

        # 7. Incompatible serving units (240ml vs 100g) must NOT compare numbers
        yogurt = by_name["Greek Low-Fat Plain Yogurt"]
        comp_incompat = compare_products(
            CompareProductsRequest(product_a_id=almond.id, product_b_id=yogurt.id, language="en-US"),
            db=db,
        )
        assert_test(
            comp_incompat.nutritional_comparison.compatible is False
            and comp_incompat.nutritional_comparison.incompatibility_reason is not None
            and all(not r.comparable for r in comp_incompat.nutritional_comparison.rows),
            "Incompatible serving units (ml vs g) refuse misleading numeric comparison"
        )

        # 8. Missing data handling
        coffee = by_name["Artisan Roasted Coffee Beans"]
        comp_missing = compare_products(
            CompareProductsRequest(product_a_id=almond.id, product_b_id=coffee.id, language="en-US"),
            db=db,
        )
        assert_test(
            comp_missing.price_comparison.comparable is False
            and comp_missing.nutritional_comparison.compatible is False
            and comp_missing.ingredient_comparison.has_data_b is False
            and len(comp_missing.missing_data_notes) >= 2,
            "Missing data on price/nutrition/ingredients handled honestly without guessing"
        )

        # 9. Currency mismatch guard
        p_usd = ProductDetail(id=901, product_name="Item USD", source_type="test", price="$3.50")
        p_inr = ProductDetail(id=902, product_name="Item INR", source_type="test", price="₹55.00")
        comp_curr = compare_two_products(p_usd, p_inr)
        assert_test(
            comp_curr.price_comparison.comparable is False and "mismatch" in comp_curr.price_comparison.reason.lower(),
            "Price comparison rejects mismatched currencies ($ vs ₹)"
        )

        # 10. Spoken summary (English & Hindi)
        comp_hi = compare_products(
            CompareProductsRequest(product_a_id=almond.id, product_b_id=oat_milk.id, language="hi-IN"),
            db=db,
        )
        assert_test(
            bool(comp_norm.spoken_summary) and "Comparing" in comp_norm.spoken_summary
            and comp_hi.detected_language == "hi-IN" and "उत्पाद तुलना" in comp_hi.spoken_summary,
            "Spoken comparison summary generated accurately in English and Hindi"
        )

    finally:
        db.close()

    print(f"\nBACKEND PRODUCTS TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    run_products_tests()
