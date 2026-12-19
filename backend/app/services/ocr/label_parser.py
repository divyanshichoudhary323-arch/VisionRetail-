import calendar
import re
from datetime import date, datetime, timezone
from typing import Dict, List, Optional, Tuple

from backend.app.schemas.ocr import (
    BarcodeInfo,
    DateWarning,
    ExtractedDateInfo,
    NutritionFacts,
)

COMMON_ALLERGENS = [
    ("peanuts", "Peanuts"),
    ("peanut", "Peanuts"),
    ("tree nuts", "Tree Nuts"),
    ("almond", "Tree Nuts (Almonds)"),
    ("cashew", "Tree Nuts (Cashews)"),
    ("walnut", "Tree Nuts (Walnuts)"),
    ("hazelnut", "Tree Nuts (Hazelnuts)"),
    ("pistachio", "Tree Nuts (Pistachios)"),
    ("milk", "Milk / Dairy"),
    ("lactose", "Milk / Lactose"),
    ("whey", "Milk (Whey)"),
    ("casein", "Milk (Casein)"),
    ("soy", "Soy"),
    ("soya", "Soy"),
    ("wheat", "Wheat / Gluten"),
    ("gluten", "Gluten"),
    ("barley", "Gluten (Barley)"),
    ("egg", "Eggs"),
    ("sesame", "Sesame"),
    ("shellfish", "Shellfish"),
    ("fish", "Fish"),
    ("mustard", "Mustard"),
]

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

def _parse_date_string(raw: str) -> Tuple[Optional[date], bool, str]:
    """
    Strictly validates a date token into a calendar date without guessing invalid dates.
    Supports:
    - YYYY-MM-DD / YYYY/MM/DD
    - DD/MM/YYYY / DD-MM-YYYY / DD.MM.YYYY
    - MM/YYYY / MM-YYYY / MM.YYYY (uses last day of month for expiry safety)
    - DD Mon YYYY / Mon DD, YYYY / Mon YYYY
    """
    s = raw.strip()
    if not s:
        return None, False, "Empty date string"

    # 1. YYYY-MM-DD or YYYY/MM/DD
    m = re.match(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$", s)
    if m:
        try:
            y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
            parsed = date(y, mo, d)
            return parsed, True, "Validated calendar date (YYYY-MM-DD)"
        except ValueError:
            return None, False, f"Invalid calendar date '{s}'"

    # 2. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (or MM/DD/YYYY if first > 12 vs second > 12)
    m = re.match(r"^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$", s)
    if m:
        a, b, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if y < 100:
            y += 2000
        # Prefer DD/MM/YYYY for retail packaging, fallback to MM/DD/YYYY only if a <= 12 and b > 12
        day, month = a, b
        if month > 12 and day <= 12:
            month, day = a, b
        try:
            parsed = date(y, month, day)
            return parsed, True, "Validated calendar date"
        except ValueError:
            return None, False, f"Invalid calendar date '{s}'"

    # 3. MM/YYYY or MM-YYYY
    m = re.match(r"^(\d{1,2})[-/.](\d{4})$", s)
    if m:
        mo, y = int(m.group(1)), int(m.group(2))
        if 1 <= mo <= 12:
            last_day = calendar.monthrange(y, mo)[1]
            return date(y, mo, last_day), True, "Validated month/year date"
        return None, False, f"Invalid month '{mo}' in '{s}'"

    # 4. DD Mon YYYY or DD Month YYYY
    m = re.match(r"^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$", s)
    if m:
        d, mon_str, y = int(m.group(1)), m.group(2).lower(), int(m.group(3))
        mo = MONTH_MAP.get(mon_str)
        if mo:
            try:
                return date(y, mo, d), True, "Validated calendar date"
            except ValueError:
                return None, False, f"Invalid calendar date '{s}'"

    # 5. Mon DD, YYYY or Month DD YYYY
    m = re.match(r"^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$", s)
    if m:
        mon_str, d, y = m.group(1).lower(), int(m.group(2)), int(m.group(3))
        mo = MONTH_MAP.get(mon_str)
        if mo:
            try:
                return date(y, mo, d), True, "Validated calendar date"
            except ValueError:
                return None, False, f"Invalid calendar date '{s}'"

    # 6. Mon YYYY or Month YYYY
    m = re.match(r"^([A-Za-z]+)[\s/-]+(\d{4})$", s)
    if m:
        mon_str, y = m.group(1).lower(), int(m.group(2))
        mo = MONTH_MAP.get(mon_str)
        if mo:
            last_day = calendar.monthrange(y, mo)[1]
            return date(y, mo, last_day), True, "Validated month/year date"

    return None, False, f"Unrecognized date format '{s}'"

def _month_year_parts(raw: str) -> Optional[Tuple[int, int]]:
    numeric = re.match(r"^(\d{1,2})[-/.](\d{4})$", raw.strip())
    if numeric:
        month, year = int(numeric.group(1)), int(numeric.group(2))
        return (year, month) if 1 <= month <= 12 else None

    named = re.match(r"^([A-Za-z]+)[\s/-]+(\d{4})$", raw.strip())
    if named:
        month = MONTH_MAP.get(named.group(1).lower())
        if month:
            return int(named.group(2)), month
    return None

def _extract_labeled_date(
    lines: List[str],
    keywords: List[str],
    preserve_month_precision: bool = False,
) -> ExtractedDateInfo:
    date_token_pattern = (
        r"(\d{4}[-/]\d{1,2}[-/]\d{1,2}"
        r"|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}"
        r"|\d{1,2}[-/.]\d{4}"
        r"|\d{1,2}\s+[A-Za-z]{3,9},?\s+\d{4}"
        r"|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}"
        r"|[A-Za-z]{3,9}[\s/-]+\d{4})"
    )
    kw_pattern = "|".join(keywords)
    full_regex = re.compile(
        rf"(?:{kw_pattern})\.?\s*(?:date|on|before|by)?\s*[:\-]?\s*{date_token_pattern}",
        re.IGNORECASE,
    )

    for line in lines:
        match = full_regex.search(line)
        if match:
            raw_val = match.group(1).strip()
            parsed_dt, is_valid, msg = _parse_date_string(raw_val)
            normalized = parsed_dt.isoformat() if parsed_dt else None
            month_parts = _month_year_parts(raw_val) if preserve_month_precision else None
            if is_valid and month_parts:
                year, month = month_parts
                normalized = f"{year:04d}-{month:02d}"
                msg = "Validated month/year date (month precision)"
            return ExtractedDateInfo(
                detected=True,
                raw_value=raw_val,
                normalized_date=normalized,
                is_valid=is_valid,
                validation_message=msg,
            )

    return ExtractedDateInfo(
        detected=False,
        raw_value=None,
        normalized_date=None,
        is_valid=False,
        validation_message="Not detected",
    )

def _validate_ean13_checksum(digits: str) -> Optional[bool]:
    if len(digits) != 13 or not digits.isdigit():
        return None
    total = sum(int(d) * (1 if i % 2 == 0 else 3) for i, d in enumerate(digits[:12]))
    check = (10 - (total % 10)) % 10
    return check == int(digits[12])

def _validate_upca_checksum(digits: str) -> Optional[bool]:
    if len(digits) != 12 or not digits.isdigit():
        return None
    odd_sum = sum(int(digits[i]) for i in range(0, 11, 2))
    even_sum = sum(int(digits[i]) for i in range(1, 11, 2))
    check = (10 - ((odd_sum * 3 + even_sum) % 10)) % 10
    return check == int(digits[11])

def _extract_barcode(lines: List[str]) -> BarcodeInfo:
    valid_lengths = {8, 12, 13, 14}
    labeled_re = re.compile(
        r"(?:barcode|ean|upc|gtin)\s*[:\-]?\s*(\d+(?: \d+)*)(?!\d)",
        re.IGNORECASE,
    )
    standalone_re = re.compile(r"^\s*(\d+(?: \d+)+|\d+)\s*$")

    code = None
    for line in lines:
        if re.search(r"\b(?:phone|mobile|telephone|tel|contact)\b", line, re.IGNORECASE):
            continue
        m = labeled_re.search(line)
        if m:
            candidate = m.group(1).replace(" ", "")
            if len(candidate) in valid_lengths:
                code = candidate
                break
    if not code:
        for line in lines:
            if re.search(r"\b(?:phone|mobile|telephone|tel|contact)\b", line, re.IGNORECASE):
                continue
            m = standalone_re.match(line)
            if m:
                candidate = m.group(1).replace(" ", "")
                if len(candidate) in valid_lengths:
                    code = candidate
                    break

    if not code:
        return BarcodeInfo(detected=False)

    fmt_map = {8: "EAN-8", 12: "UPC-A", 13: "EAN-13", 14: "GTIN-14"}
    fmt = fmt_map.get(len(code), "Numeric Barcode")
    checksum = None
    if len(code) == 13:
        checksum = _validate_ean13_checksum(code)
    elif len(code) == 12:
        checksum = _validate_upca_checksum(code)

    return BarcodeInfo(
        detected=True,
        value=code,
        format_hint=fmt,
        checksum_valid=checksum,
    )

def _extract_product_name(lines: List[str]) -> Optional[str]:
    explicit_re = re.compile(r"^(?:product(?:\s+name)?|item(?:\s+name)?|brand)\s*[:\-]\s*(.+)$", re.IGNORECASE)
    for line in lines:
        m = explicit_re.match(line)
        if m and m.group(1).strip():
            return m.group(1).strip()

    # Otherwise check if the first substantive line is a clean title (not a field label)
    skip_prefixes = (
        "ingredients", "contains", "nutrition", "serving", "calories", "energy",
        "mfg", "mfd", "pkd", "exp", "expiry", "best before", "use by",
        "mrp", "price", "barcode", "ean", "upc", "net wt", "net weight"
    )
    for line in lines:
        lower = line.lower()
        if any(lower.startswith(p) for p in skip_prefixes):
            continue
        if len(line) >= 3 and re.search(r"[A-Za-z\u0900-\u097F]{2,}", line):
            # Ignore pure noisy OCR symbols
            alpha_count = sum(1 for c in line if c.isalnum() or c.isspace())
            if alpha_count / max(len(line), 1) >= 0.70:
                return line.strip()
    return None

def _extract_ingredients_and_allergens(raw_text: str, lines: List[str]) -> Tuple[List[str], Optional[str], List[str]]:
    ing_re = re.compile(r"(?:ingredients|composition)\s*[:\-]\s*(.+)", re.IGNORECASE)
    allergen_re = re.compile(r"(?:allergen\s*(?:warning|info|advice)?|contains)\s*[:\-]\s*(.+)", re.IGNORECASE)

    ingredients_raw = None
    for idx, line in enumerate(lines):
        m = ing_re.search(line)
        if m:
            collected = [m.group(1).strip()]
            # Capture continuation lines until another label header or blank break
            for next_line in lines[idx + 1:]:
                if re.match(
                    r"^(?:nutrition|serving|calories|energy|protein|fat|carb|sugar|sodium|mfg|mfd|exp|best before|use by|mrp|price|barcode|allergen|contains)\b",
                    next_line,
                    re.IGNORECASE,
                ):
                    break
                collected.append(next_line.strip())
            ingredients_raw = " ".join(collected).strip()
            break

    ingredients_list: List[str] = []
    if ingredients_raw:
        # Remove trailing period and split by comma/semicolon outside parentheses roughly
        cleaned = ingredients_raw.rstrip(".")
        parts = [p.strip() for p in re.split(r"[,;]", cleaned) if p.strip()]
        ingredients_list = parts

    # Extract allergens only from detected ingredients or explicit allergen/contains lines
    allergen_source_text = ingredients_raw or ""
    for line in lines:
        m = allergen_re.search(line)
        if m:
            allergen_source_text += " " + m.group(1)

    detected_allergens: List[str] = []
    src_lower = allergen_source_text.lower()
    if src_lower.strip():
        for kw, display_name in COMMON_ALLERGENS:
            if re.search(rf"\b{re.escape(kw)}s?\b", src_lower) and display_name not in detected_allergens:
                detected_allergens.append(display_name)

    return ingredients_list, ingredients_raw, detected_allergens

def _extract_nutrition(lines: List[str]) -> Optional[NutritionFacts]:
    joined = "\n".join(lines)
    patterns: Dict[str, str] = {
        "serving_size": r"serving\s+size\s*[:\-]?\s*([^\n]+)",
        "calories": r"(?:calories|energy)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:kcal|cal|kj)?)",
        "protein": r"protein\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g|mg))",
        "total_fat": r"(?:total\s+)?fat\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g|mg))",
        "saturated_fat": r"saturated\s+fat\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g|mg))",
        "carbohydrates": r"(?:total\s+)?carbohydrates?\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g|mg))",
        "sugar": r"(?:total\s+)?sugars?\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g|mg))",
        "fiber": r"(?:dietary\s+)?fib(?:er|re)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g|mg))",
        "sodium": r"sodium\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:mg|g))",
    }

    extracted: Dict[str, Optional[str]] = {}
    raw_lines: List[str] = []

    for field, pat in patterns.items():
        m = re.search(pat, joined, re.IGNORECASE)
        extracted[field] = m.group(1).strip() if m else None

    for line in lines:
        if re.search(r"\b(serving|calories|energy|protein|fat|carb|sugar|fiber|fibre|sodium|nutrition)\b", line, re.IGNORECASE):
            raw_lines.append(line)

    has_any = any(v is not None for v in extracted.values())
    if not has_any:
        return None

    return NutritionFacts(
        serving_size=extracted["serving_size"],
        calories=extracted["calories"],
        protein=extracted["protein"],
        total_fat=extracted["total_fat"],
        saturated_fat=extracted["saturated_fat"],
        carbohydrates=extracted["carbohydrates"],
        sugar=extracted["sugar"],
        fiber=extracted["fiber"],
        sodium=extracted["sodium"],
        raw_lines=raw_lines,
    )

def _extract_price(lines: List[str]) -> Optional[str]:
    mrp_pattern = re.compile(
        r"(?:\bM\.?\s*R\.?\s*P\.?|\bmaximum\s+retail\s+price\b)"
        r"\s*[:\-]?\s*(?P<currency_before>rs\.?|inr|usd|\$|€|£|₹)?\s*"
        r"(?P<amount>\d+(?:[.,]\d{1,2})?)(?!\d)\s*"
        r"(?P<currency_after>rs\.?|inr|usd)?",
        re.IGNORECASE,
    )
    unit_price_label = re.compile(r"\b(?:usp|unit\s+price)\b", re.IGNORECASE)
    unit_price_suffix = re.compile(
        r"^\s*(?:/\s*(?:ml|g|100\s*g?)\b|\bper\s+(?:ml|gram|100(?:\s*(?:g|grams?))?)\b)",
        re.IGNORECASE,
    )

    def has_unit_price_context(line: str, end: int) -> bool:
        return (
            unit_price_label.search(line[:end]) is not None
            or unit_price_suffix.search(line[end:]) is not None
        )

    for line in lines:
        match = mrp_pattern.search(line)
        if match and unit_price_suffix.search(line[match.end():]) is None:
            currency = match.group("currency_before") or match.group("currency_after") or ""
            return f"{currency}{match.group('amount')}"

    # Require explicit currency symbol or Price/Cost/Retail label to avoid false positives.
    price_patterns = [
        re.compile(r"(?:mrp|price|cost|retail)\s*[:\-]?\s*((?:rs\.?|inr|usd|\$|€|£|₹)\s*\d+(?:[.,]\d{1,2})?)", re.IGNORECASE),
        re.compile(r"(?:mrp|price)\s*[:\-]?\s*(\d+(?:[.,]\d{1,2})?\s*(?:rs\.?|inr|usd))", re.IGNORECASE),
        re.compile(r"((?:₹|\$|€|£)\s*\d+(?:[.,]\d{1,2})?)"),
    ]
    for line in lines:
        for pat in price_patterns:
            m = pat.search(line)
            if m and not has_unit_price_context(line, m.end(1)):
                return m.group(1).strip()
    return None

def _add_months(value: date, months: int) -> date:
    month_index = value.year * 12 + value.month - 1 + months
    year, month_index = divmod(month_index, 12)
    month = month_index + 1
    day = min(value.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)

def _extract_duration_expiry(
    lines: List[str],
    manufacturing_date: ExtractedDateInfo,
) -> ExtractedDateInfo:
    label_re = re.compile(
        r"^\s*(?:use\s+(?:before|within)|best\s+before|expiry|exp\.?)\s*[:\-]?",
        re.IGNORECASE,
    )
    duration_re = re.compile(
        r"\b(?P<count>\d+)\s*(?P<unit>months?|years?)\s+"
        r"(?:from|after)\s+(?:the\s+)?"
        r"(?:(?:date\s+of\s+)?manufactur(?:e|ing)|mfg\.?(?:\s+date)?|"
        r"mfd\.?(?:\s+date)?|pack(?:ing|ed)?(?:\s+date)?)\b",
        re.IGNORECASE,
    )

    for line in lines:
        if not label_re.search(line):
            continue
        match = duration_re.search(line)
        if not match:
            continue
        if (
            not manufacturing_date.detected
            or not manufacturing_date.is_valid
            or not manufacturing_date.normalized_date
        ):
            return ExtractedDateInfo()

        normalized_mfg = manufacturing_date.normalized_date
        month_precision = re.fullmatch(r"\d{4}-\d{2}", normalized_mfg) is not None
        if month_precision:
            year, month = (int(value) for value in normalized_mfg.split("-"))
            mfg_day = date(year, month, 1)
        else:
            mfg_day = date.fromisoformat(normalized_mfg)

        count = int(match.group("count"))
        unit = match.group("unit").lower()
        months = count * 12 if unit.startswith("year") else count
        expiry_day = _add_months(mfg_day, months)
        if month_precision:
            expiry_day = date(
                expiry_day.year,
                expiry_day.month,
                calendar.monthrange(expiry_day.year, expiry_day.month)[1],
            )
        return ExtractedDateInfo(
            detected=True,
            raw_value=line,
            normalized_date=expiry_day.isoformat(),
            is_valid=True,
            validation_message=(
                f"Calculated: {count} {unit} after the manufacturing date "
                f"{manufacturing_date.raw_value}. Not printed as a date on the label."
            ),
        )
    return ExtractedDateInfo()

def _date_from_normalized(value: str) -> date:
    month_match = re.fullmatch(r"(\d{4})-(\d{2})", value)
    if month_match:
        return date(int(month_match.group(1)), int(month_match.group(2)), 1)
    return date.fromisoformat(value)

def parse_label_text(raw_text: str, reference_date: Optional[date] = None) -> Dict[str, object]:
    """
    Strictly parses preserved OCR text into structured retail label fields.
    Never guesses missing fields. Emits date warnings ONLY when dates are
    detected and validated as real calendar dates.
    """
    today = reference_date or datetime.now(timezone.utc).date()
    lines = [ln.strip() for ln in (raw_text or "").splitlines() if ln.strip()]

    product_name = _extract_product_name(lines)
    ingredients, ingredients_raw, allergens = _extract_ingredients_and_allergens(raw_text, lines)
    nutrition = _extract_nutrition(lines)
    mfg_date = _extract_labeled_date(
        lines,
        [r"mfg\.?", r"mfd\.?", r"manufactur(?:ed|ing|e)", r"pkd\.?", r"packed"],
        preserve_month_precision=True,
    )
    exp_date = _extract_labeled_date(
        lines,
        [r"exp\.?", r"expiry", r"best\s+before", r"use\s+(?:by|before)", r"bb"],
    )
    if not exp_date.detected:
        exp_date = _extract_duration_expiry(lines, mfg_date)
    price = _extract_price(lines)
    barcode = _extract_barcode(lines)

    # Strict date validation & warning generation
    date_warnings: List[DateWarning] = []
    if exp_date.detected and exp_date.is_valid and exp_date.normalized_date:
        exp_dt = _date_from_normalized(exp_date.normalized_date)
        days_left = (exp_dt - today).days
        if days_left < 0:
            date_warnings.append(
                DateWarning(
                    severity="critical",
                    code="expired",
                    message=f"EXPIRED PRODUCT WARNING: Expiry date {exp_date.normalized_date} passed {abs(days_left)} day(s) ago.",
                )
            )
        elif days_left <= 30:
            date_warnings.append(
                DateWarning(
                    severity="warning",
                    code="expiring_soon",
                    message=f"Expiring Soon: Expiry date {exp_date.normalized_date} is in {days_left} day(s).",
                )
            )

    if (
        mfg_date.detected and mfg_date.is_valid and mfg_date.normalized_date
        and exp_date.detected and exp_date.is_valid and exp_date.normalized_date
    ):
        if _date_from_normalized(mfg_date.normalized_date) > _date_from_normalized(exp_date.normalized_date):
            date_warnings.append(
                DateWarning(
                    severity="warning",
                    code="invalid_date_order",
                    message="Detected manufacturing date is later than detected expiry date. Please verify the label visually.",
                )
            )

    # Identify missing fields transparently
    missing_fields: List[str] = []
    if not product_name:
        missing_fields.append("product_name")
    if not ingredients:
        missing_fields.append("ingredients")
    if not nutrition:
        missing_fields.append("nutritional_info")
    if not mfg_date.detected:
        missing_fields.append("manufacturing_date")
    if not exp_date.detected:
        missing_fields.append("expiry_date")
    if not price:
        missing_fields.append("price")
    if not barcode.detected:
        missing_fields.append("barcode")

    highlights: List[str] = []
    for w in date_warnings:
        highlights.append(w.message)
    if allergens:
        highlights.append(f"Allergens detected: {', '.join(allergens)}")
    if price:
        highlights.append(f"Price detected: {price}")
    if exp_date.is_valid and not date_warnings:
        highlights.append(f"Valid Expiry Date: {exp_date.normalized_date}")

    return {
        "product_name": product_name,
        "ingredients": ingredients,
        "ingredients_raw": ingredients_raw,
        "allergens": allergens,
        "nutritional_info": nutrition,
        "manufacturing_date": mfg_date,
        "expiry_date": exp_date,
        "price": price,
        "barcode": barcode,
        "date_warnings": date_warnings,
        "highlights": highlights,
        "missing_fields": missing_fields,
    }
