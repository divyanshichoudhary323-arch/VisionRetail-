import re
from typing import Optional, Tuple, List

from backend.app.schemas.products import (
    ProductDetail,
    ProductComparisonResponse,
    NutritionalComparison,
    NutrientComparisonRow,
    IngredientComparison,
    PriceComparison,
)

NUTRIENT_SPECS = [
    ("calories", "Calories", "kcal"),
    ("protein", "Protein", "g"),
    ("total_fat", "Total Fat", "g"),
    ("carbohydrates", "Carbohydrates", "g"),
    ("sugar", "Sugar", "g"),
    ("fiber", "Dietary Fiber", "g"),
    ("sodium", "Sodium", "mg"),
]

def _parse_serving_size(raw: Optional[str]) -> Optional[Tuple[float, str]]:
    """
    Parses serving size into canonical (amount, dimension_unit) where
    dimension_unit is 'ml' (volume) or 'g' (mass).
    Returns None if missing or non-standard unit (e.g. '1 piece').
    """
    if not raw:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)\s*(ml|l|g|kg)\b", raw.lower())
    if not m:
        return None
    val = float(m.group(1))
    unit = m.group(2)
    if val <= 0:
        return None
    if unit == "l":
        return val * 1000.0, "ml"
    if unit == "kg":
        return val * 1000.0, "g"
    return val, unit

def _parse_nutrient_value(raw: Optional[str], expected_unit: str) -> Optional[float]:
    """Parses nutrient amount normalized to expected_unit (kcal, g, mg)."""
    if raw is None:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)\s*(kcal|cal|kj|mg|g)?", str(raw).lower())
    if not m:
        return None
    val = float(m.group(1))
    unit = m.group(2) or expected_unit

    if expected_unit == "kcal":
        if unit == "kj":
            return val / 4.184
        return val
    if expected_unit == "g":
        if unit == "mg":
            return val / 1000.0
        return val
    if expected_unit == "mg":
        if unit == "g":
            return val * 1000.0
        return val
    return val

def _parse_price(raw: Optional[str]) -> Optional[Tuple[float, str]]:
    """Parses currency symbol/code and numeric value from price string."""
    if not raw:
        return None
    s = raw.strip()
    currency = None
    if "$" in s or "USD" in s.upper():
        currency = "$"
    elif "₹" in s or "RS" in s.upper() or "INR" in s.upper():
        currency = "₹"
    elif "€" in s or "EUR" in s.upper():
        currency = "€"
    elif "£" in s or "GBP" in s.upper():
        currency = "£"
    else:
        return None

    m = re.search(r"(\d+(?:[.,]\d{1,2})?)", s)
    if not m:
        return None
    val = float(m.group(1).replace(",", ""))
    return val, currency

def compare_two_products(
    product_a: ProductDetail,
    product_b: ProductDetail,
    language: str = "en-US",
) -> ProductComparisonResponse:
    is_hindi = "hi" in str(language).lower().replace("_", "-")
    missing_notes: List[str] = []
    nutrient_labels_hi = {
        "Calories": "कैलोरी",
        "Protein": "प्रोटीन",
        "Total Fat": "कुल वसा",
        "Carbohydrates": "कार्बोहाइड्रेट",
        "Sugar": "चीनी",
        "Dietary Fiber": "आहारीय फाइबर",
        "Sodium": "सोडियम",
    }
    unit_labels_hi = {"kcal": "किलो कैलोरी", "g": "ग्राम", "mg": "मिलीग्राम"}

    def label_for(label: str) -> str:
        return nutrient_labels_hi.get(label, label) if is_hindi else label

    # 1. Nutritional comparison with strict unit & serving-size compatibility check
    nut_a = product_a.nutritional_info or {}
    nut_b = product_b.nutritional_info or {}
    srv_a_raw = nut_a.get("serving_size")
    srv_b_raw = nut_b.get("serving_size")
    parsed_srv_a = _parse_serving_size(srv_a_raw)
    parsed_srv_b = _parse_serving_size(srv_b_raw)

    compatible = False
    normalized = False
    incompat_reason = None
    basis = "Incompatible / Missing Serving Sizes"
    scale_a = 1.0
    scale_b = 1.0

    if not product_a.nutritional_info or not product_b.nutritional_info:
        incompat_reason = (
            "एक या दोनों उत्पादों के पोषण संबंधी विवरण उपलब्ध नहीं हैं।"
            if is_hindi
            else "One or both products do not have nutritional information available."
        )
        missing_notes.append(
            "कम से कम एक उत्पाद में पोषण संबंधी तथ्य उपलब्ध नहीं हैं।"
            if is_hindi
            else "Nutritional facts missing on at least one product."
        )
    elif not parsed_srv_a or not parsed_srv_b:
        if is_hindi:
            incompat_reason = (
                f"सर्विंग का आकार अनुपलब्ध या तुलनीय नहीं है "
                f"(उत्पाद A: {srv_a_raw or 'अनुपलब्ध'} बनाम उत्पाद B: {srv_b_raw or 'अनुपलब्ध'})।"
            )
            missing_notes.append("सर्विंग का आकार अनुपलब्ध है या इकाई मानक नहीं है।")
        else:
            incompat_reason = (
                f"Serving size units are missing or non-comparable ({srv_a_raw or 'Missing'} vs {srv_b_raw or 'Missing'})."
            )
            missing_notes.append("Serving size missing or non-standard unit.")
    elif parsed_srv_a[1] != parsed_srv_b[1]:
        incompat_reason = (
            f"असंगत सर्विंग इकाइयाँ: उत्पाद A में आयतन ({srv_a_raw}) है जबकि उत्पाद B में वजन ({srv_b_raw}) है। सीधी तुलना संभव नहीं है।"
            if is_hindi
            else f"Incompatible serving units: Product A uses volume ({srv_a_raw}) while Product B uses weight ({srv_b_raw}). Cannot compare directly."
        )
    else:
        compatible = True
        amt_a, unit_dim = parsed_srv_a
        amt_b, _ = parsed_srv_b
        if abs(amt_a - amt_b) < 1e-6:
            normalized = False
            basis = (
                f"प्रति {int(amt_a) if amt_a.is_integer() else amt_a}{unit_dim} सर्विंग की सीधी तुलना"
                if is_hindi
                else f"Direct comparison per {int(amt_a) if amt_a.is_integer() else amt_a}{unit_dim} serving"
            )
        else:
            normalized = True
            scale_a = 100.0 / amt_a
            scale_b = 100.0 / amt_b
            basis = (
                f"प्रति 100{unit_dim} सामान्यीकृत तुलना ({srv_a_raw} और {srv_b_raw} से परिवर्तित)"
                if is_hindi
                else f"Normalized comparison per 100{unit_dim} (converted from {srv_a_raw} and {srv_b_raw})"
            )

    rows: List[NutrientComparisonRow] = []
    for key, label, unit in NUTRIENT_SPECS:
        raw_a = nut_a.get(key)
        raw_b = nut_b.get(key)
        if not compatible:
            rows.append(
                NutrientComparisonRow(
                    nutrient=label_for(label),
                    value_a=str(raw_a) if raw_a is not None else ("अनुपलब्ध" if is_hindi else "Not available"),
                    value_b=str(raw_b) if raw_b is not None else ("अनुपलब्ध" if is_hindi else "Not available"),
                    unit=unit,
                    difference_note=(
                        "तुलना नहीं की गई (सर्विंग का आकार असंगत या अनुपलब्ध है)"
                        if is_hindi
                        else "Not compared (incompatible or missing serving size)"
                    ),
                    comparable=False,
                )
            )
            continue

        num_a = _parse_nutrient_value(raw_a, unit)
        num_b = _parse_nutrient_value(raw_b, unit)
        if num_a is None or num_b is None:
            rows.append(
                NutrientComparisonRow(
                    nutrient=label_for(label),
                    value_a=str(raw_a) if raw_a is not None else ("अनुपलब्ध" if is_hindi else "Not available"),
                    value_b=str(raw_b) if raw_b is not None else ("अनुपलब्ध" if is_hindi else "Not available"),
                    unit=unit,
                    difference_note=(
                        "एक या दोनों उत्पादों में मान अनुपलब्ध है"
                        if is_hindi
                        else "Missing value on one or both products"
                    ),
                    comparable=False,
                )
            )
            continue

        comp_a = round(num_a * scale_a, 2)
        comp_b = round(num_b * scale_b, 2)
        diff = round(comp_a - comp_b, 2)
        norm_a_str = f"{comp_a:g} {unit}"
        norm_b_str = f"{comp_b:g} {unit}"

        if abs(diff) < 0.01:
            diff_note = f"बराबर ({norm_a_str})" if is_hindi else f"Equal ({norm_a_str})"
        elif diff > 0:
            diff_note = (
                f"{product_a.product_name} में +{abs(diff):g} {unit_labels_hi.get(unit, unit)} अधिक है"
                if is_hindi
                else f"{product_a.product_name} has +{abs(diff):g} {unit} more"
            )
        else:
            diff_note = (
                f"{product_b.product_name} में +{abs(diff):g} {unit_labels_hi.get(unit, unit)} अधिक है"
                if is_hindi
                else f"{product_b.product_name} has +{abs(diff):g} {unit} more"
            )

        rows.append(
            NutrientComparisonRow(
                nutrient=label_for(label),
                value_a=str(raw_a),
                value_b=str(raw_b),
                normalized_a=norm_a_str,
                normalized_b=norm_b_str,
                unit=unit,
                difference_note=diff_note,
                comparable=True,
            )
        )

    nut_comparison = NutritionalComparison(
        compatible=compatible,
        normalized=normalized,
        comparison_basis=basis,
        serving_size_a=srv_a_raw,
        serving_size_b=srv_b_raw,
        incompatibility_reason=incompat_reason,
        rows=rows,
    )

    # 2. Ingredient & Allergen comparison
    ing_a = product_a.ingredients or []
    ing_b = product_b.ingredients or []
    has_ing_a = len(ing_a) > 0
    has_ing_b = len(ing_b) > 0
    map_a = {i.strip().lower(): i.strip() for i in ing_a}
    map_b = {i.strip().lower(): i.strip() for i in ing_b}
    shared = [map_a[k] for k in map_a if k in map_b]
    only_a = [map_a[k] for k in map_a if k not in map_b]
    only_b = [map_b[k] for k in map_b if k not in map_a]

    ing_missing_note = None
    if not has_ing_a or not has_ing_b:
        ing_missing_note = (
            "एक या दोनों उत्पादों की सामग्री सूची अनुपलब्ध है।"
            if is_hindi
            else "Ingredient list is missing for one or both products."
        )
        missing_notes.append(ing_missing_note)

    ing_comparison = IngredientComparison(
        has_data_a=has_ing_a,
        has_data_b=has_ing_b,
        shared_ingredients=shared,
        unique_to_a=only_a,
        unique_to_b=only_b,
        allergens_a=product_a.allergens or [],
        allergens_b=product_b.allergens or [],
        missing_note=ing_missing_note,
    )

    # 3. Reliable Price comparison
    parsed_price_a = _parse_price(product_a.price)
    parsed_price_b = _parse_price(product_b.price)
    if not product_a.price or not product_b.price:
        price_comp = PriceComparison(
            comparable=False,
            price_a=product_a.price,
            price_b=product_b.price,
            reason=(
                "एक या दोनों उत्पादों की विश्वसनीय कीमत उपलब्ध नहीं है।"
                if is_hindi
                else "Reliable price data is missing for one or both products."
            ),
        )
        missing_notes.append(
            "कम से कम एक उत्पाद की कीमत अनुपलब्ध है।"
            if is_hindi
            else "Price missing for at least one product."
        )
    elif not parsed_price_a or not parsed_price_b:
        price_comp = PriceComparison(
            comparable=False,
            price_a=product_a.price,
            price_b=product_b.price,
            reason=(
                "कीमत की संख्या और मुद्रा को पढ़कर तुलना नहीं की जा सकी।"
                if is_hindi
                else "Unable to parse numeric currency values for price comparison."
            ),
        )
    elif parsed_price_a[1] != parsed_price_b[1]:
        price_comp = PriceComparison(
            comparable=False,
            price_a=product_a.price,
            price_b=product_b.price,
            reason=(
                f"मुद्रा मेल नहीं खाती ({parsed_price_a[1]} बनाम {parsed_price_b[1]}). सीधी तुलना संभव नहीं है।"
                if is_hindi
                else f"Currency mismatch ({parsed_price_a[1]} vs {parsed_price_b[1]}). Cannot compare directly."
            ),
        )
    else:
        val_a, curr = parsed_price_a
        val_b, _ = parsed_price_b
        diff = round(abs(val_a - val_b), 2)
        if diff < 0.01:
            cheaper = None
            diff_txt = (
                f"समान कीमत ({curr}{val_a:.2f})"
                if is_hindi
                else f"Same price ({curr}{val_a:.2f})"
            )
        elif val_a < val_b:
            cheaper = product_a.product_name
            diff_txt = (
                f"{product_a.product_name} {curr}{diff:.2f} सस्ता है ({product_a.price} बनाम {product_b.price})"
                if is_hindi
                else f"{product_a.product_name} is {curr}{diff:.2f} cheaper ({product_a.price} vs {product_b.price})"
            )
        else:
            cheaper = product_b.product_name
            diff_txt = (
                f"{product_b.product_name} {curr}{diff:.2f} सस्ता है ({product_b.price} बनाम {product_a.price})"
                if is_hindi
                else f"{product_b.product_name} is {curr}{diff:.2f} cheaper ({product_b.price} vs {product_a.price})"
            )
        price_comp = PriceComparison(
            comparable=True,
            price_a=product_a.price,
            price_b=product_b.price,
            cheaper_product=cheaper,
            difference_text=diff_txt,
            reason=(
                "दोनों उत्पादों की मुद्राएँ मेल खाती हैं और कीमत उपलब्ध है।"
                if is_hindi
                else "Both products have matching currency price data."
            ),
        )

    # 4. Spoken summary (English or Hindi)
    spoken = _build_spoken_comparison(
        product_a, product_b, nut_comparison, ing_comparison, price_comp, is_hindi
    )

    return ProductComparisonResponse(
        product_a=product_a,
        product_b=product_b,
        nutritional_comparison=nut_comparison,
        ingredient_comparison=ing_comparison,
        price_comparison=price_comp,
        missing_data_notes=missing_notes,
        spoken_summary=spoken,
        detected_language="hi-IN" if is_hindi else "en-US",
    )

def _build_spoken_comparison(
    product_a: ProductDetail,
    product_b: ProductDetail,
    nut: NutritionalComparison,
    ing: IngredientComparison,
    price: PriceComparison,
    is_hindi: bool,
) -> str:
    name_a = product_a.product_name
    name_b = product_b.product_name

    if is_hindi:
        parts = [f"उत्पाद तुलना: {name_a} बनाम {name_b}।"]
        if price.comparable and price.difference_text:
            parts.append(f"कीमत: {price.difference_text}।")
        else:
            parts.append("कीमत तुलना उपलब्ध नहीं है क्योंकि दोनों उत्पादों की विश्वसनीय कीमत उपलब्ध नहीं है।")

        if nut.compatible:
            parts.append(f"पोषण तुलना ({nut.comparison_basis}):")
            for r in nut.rows:
                if r.comparable and r.nutrient in ("Calories", "Protein", "Sugar", "कैलोरी", "प्रोटीन", "चीनी"):
                    parts.append(f"{r.nutrient}: {r.difference_note}।")
        else:
            parts.append(f"पोषण तुलना नहीं की जा सकी: {nut.incompatibility_reason}")

        if ing.allergens_a or ing.allergens_b:
            a_alg = ", ".join(ing.allergens_a) if ing.allergens_a else "कोई नहीं"
            b_alg = ", ".join(ing.allergens_b) if ing.allergens_b else "कोई नहीं"
            parts.append(f"एलर्जी: {name_a} में {a_alg}; {name_b} में {b_alg}।")
        return " ".join(parts)

    parts = [f"Comparing {name_a} and {name_b}."]
    if price.comparable and price.difference_text:
        parts.append(f"Price: {price.difference_text}.")
    else:
        parts.append(f"Price comparison unavailable: {price.reason}")

    if nut.compatible:
        parts.append(f"Nutrition ({nut.comparison_basis}):")
        key_rows = [r for r in nut.rows if r.comparable and r.nutrient in ("Calories", "Protein", "Sugar")]
        for r in key_rows:
            parts.append(f"{r.nutrient}: {r.difference_note}.")
    else:
        parts.append(f"Nutritional comparison skipped: {nut.incompatibility_reason}")

    if ing.allergens_a or ing.allergens_b:
        a_alg = ", ".join(ing.allergens_a) if ing.allergens_a else "none detected"
        b_alg = ", ".join(ing.allergens_b) if ing.allergens_b else "none detected"
        parts.append(f"Allergens: {name_a} has {a_alg}; {name_b} has {b_alg}.")

    return " ".join(parts)
