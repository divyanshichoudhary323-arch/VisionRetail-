import json
import re
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.app.models.product import ScannedProduct
from backend.app.schemas.products import ProductDetail

SAMPLE_SCANNED_ITEMS = [
    {
        "product_name": "Organic Unsweetened Almond Milk",
        "category": "Plant-Based Beverage",
        "description": "Unsweetened almond beverage carton (1L). Sample scanned label record.",
        "source_type": "sample_scan",
        "is_simulated": True,
        "ingredients": ["Filtered Water", "Organic Almonds", "Sea Salt", "Calcium Carbonate", "Sunflower Lecithin"],
        "allergens": ["Tree Nuts (Almonds)"],
        "nutrition": {
            "serving_size": "240ml",
            "calories": "30 kcal",
            "protein": "1g",
            "total_fat": "2.5g",
            "carbohydrates": "1g",
            "sugar": "0g",
            "fiber": "1g",
            "sodium": "150mg",
        },
        "price": "$3.49",
        "expiry_date": "2027-06-18",
        "manufacturing_date": "2026-10-10",
        "barcode": "8901491101837",
    },
    {
        "product_name": "Barista Oat Milk Original",
        "category": "Plant-Based Beverage",
        "description": "Creamy oat beverage carton (1L). Uses 200ml serving size for unit normalization testing.",
        "source_type": "sample_scan",
        "is_simulated": True,
        "ingredients": ["Water", "Oats", "Rapeseed Oil", "Calcium Carbonate", "Sea Salt"],
        "allergens": ["Gluten (trace)"],
        "nutrition": {
            "serving_size": "200ml",
            "calories": "100 kcal",
            "protein": "2g",
            "total_fat": "5g",
            "carbohydrates": "12g",
            "sugar": "4g",
            "fiber": "1.6g",
            "sodium": "80mg",
        },
        "price": "$3.99",
        "expiry_date": "2027-05-12",
        "manufacturing_date": "2026-11-01",
        "barcode": "8901491102001",
    },
    {
        "product_name": "Horizon Low-Fat Milk 1%",
        "category": "Dairy & Refrigerated",
        "description": "Low-fat 1% organic cow milk. Sample scanned label record.",
        "source_type": "sample_scan",
        "is_simulated": True,
        "ingredients": ["Organic Lowfat Milk", "Vitamin A Palmitate", "Vitamin D3"],
        "allergens": ["Milk / Dairy"],
        "nutrition": {
            "serving_size": "240ml",
            "calories": "100 kcal",
            "protein": "8g",
            "total_fat": "2.5g",
            "carbohydrates": "12g",
            "sugar": "12g",
            "fiber": "0g",
            "sodium": "125mg",
        },
        "price": "$4.29",
        "expiry_date": "2026-12-20",
        "manufacturing_date": "2026-11-28",
        "barcode": "0742365216503",
    },
    {
        "product_name": "Greek Low-Fat Plain Yogurt",
        "category": "Dairy & Refrigerated",
        "description": "Strained plain low-fat yogurt (400g tub). Serving measured in grams.",
        "source_type": "sample_scan",
        "is_simulated": True,
        "ingredients": ["Pasteurized Low-Fat Milk", "Live Active Yogurt Cultures"],
        "allergens": ["Milk / Dairy"],
        "nutrition": {
            "serving_size": "100g",
            "calories": "59 kcal",
            "protein": "10g",
            "total_fat": "0.4g",
            "carbohydrates": "3.6g",
            "sugar": "3.2g",
            "fiber": "0g",
            "sodium": "36mg",
        },
        "price": "$2.29",
        "expiry_date": "2026-12-19",
        "manufacturing_date": "2026-11-20",
        "barcode": "8901491103336",
    },
    {
        "product_name": "Whole Grain Rolled Oats",
        "category": "Breakfast & Grains",
        "description": "Whole grain rolled oats pouch (500g). Serving measured in grams.",
        "source_type": "sample_scan",
        "is_simulated": True,
        "ingredients": ["100% Whole Grain Rolled Oats"],
        "allergens": [],
        "nutrition": {
            "serving_size": "50g",
            "calories": "190 kcal",
            "protein": "6.5g",
            "total_fat": "3.5g",
            "carbohydrates": "34g",
            "sugar": "0.5g",
            "fiber": "5g",
            "sodium": "0mg",
        },
        "price": "$4.19",
        "expiry_date": "2027-09-01",
        "manufacturing_date": "2026-09-01",
        "barcode": "8901491104449",
    },
    {
        "product_name": "Artisan Roasted Coffee Beans",
        "category": "Beverages & Coffee",
        "description": "Partial scan record with missing price, ingredients, and nutrition details.",
        "source_type": "sample_scan",
        "is_simulated": True,
        "ingredients": [],
        "allergens": [],
        "nutrition": None,
        "price": None,
        "expiry_date": None,
        "manufacturing_date": None,
        "barcode": None,
    },
]

def to_product_detail(row: ScannedProduct) -> ProductDetail:
    return ProductDetail(
        id=row.id,
        product_name=row.product_name,
        category=row.category,
        description=row.description,
        source_type=row.source_type,
        is_simulated=row.is_simulated,
        ingredients=row.get_ingredients(),
        allergens=row.get_allergens(),
        nutritional_info=row.get_nutrition(),
        price=row.price,
        expiry_date=row.expiry_date,
        manufacturing_date=row.manufacturing_date,
        barcode=row.barcode,
        confidence=row.confidence,
        created_at=row.created_at,
    )

def ensure_sample_scanned_products(db: Session) -> None:
    """Seeds sample scanned products only when the scanned_products table is completely empty."""
    count = db.query(ScannedProduct).count()
    if count > 0:
        return

    for item in SAMPLE_SCANNED_ITEMS:
        rec = ScannedProduct(
            product_name=item["product_name"],
            category=item["category"],
            description=item["description"],
            source_type=item["source_type"],
            is_simulated=item["is_simulated"],
            ingredients_json=json.dumps(item["ingredients"]) if item["ingredients"] else None,
            allergens_json=json.dumps(item["allergens"]) if item["allergens"] else None,
            nutrition_json=json.dumps(item["nutrition"]) if item["nutrition"] else None,
            price=item["price"],
            expiry_date=item["expiry_date"],
            manufacturing_date=item["manufacturing_date"],
            barcode=item["barcode"],
        )
        db.add(rec)
    db.commit()

def save_scanned_product(
    db: Session,
    product_name: str,
    category: Optional[str] = None,
    description: Optional[str] = None,
    source_type: str = "scanned",
    is_simulated: bool = False,
    ingredients: Optional[List[str]] = None,
    allergens: Optional[List[str]] = None,
    nutrition: Optional[dict] = None,
    price: Optional[str] = None,
    expiry_date: Optional[str] = None,
    manufacturing_date: Optional[str] = None,
    barcode: Optional[str] = None,
    raw_ocr_text: Optional[str] = None,
    confidence: Optional[float] = None,
    user_id: Optional[int] = None,
) -> ScannedProduct:
    rec = ScannedProduct(
        user_id=user_id,
        product_name=product_name,
        category=category,
        description=description,
        source_type=source_type,
        is_simulated=is_simulated,
        ingredients_json=json.dumps(ingredients) if ingredients else None,
        allergens_json=json.dumps(allergens) if allergens else None,
        nutrition_json=json.dumps(nutrition) if nutrition else None,
        price=price,
        expiry_date=expiry_date,
        manufacturing_date=manufacturing_date,
        barcode=barcode,
        raw_ocr_text=raw_ocr_text,
        confidence=confidence,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec

def normalize_voice_query(raw_query: str) -> str:
    """Strips conversational filler phrases from voice search queries."""
    cleaned = (raw_query or "").strip()
    cleaned = re.sub(
        r"^(?:find|search(?:\s+for)?|look\s+for|show\s+me|locate|get\s+me)\s+",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"[.?।!]+$", "", cleaned).strip()
    return cleaned

def search_products(
    db: Session,
    query: str = "",
    category: Optional[str] = None,
    seed_if_empty: bool = True,
) -> List[ProductDetail]:
    if seed_if_empty:
        ensure_sample_scanned_products(db)

    q_clean = normalize_voice_query(query)
    db_query = db.query(ScannedProduct)

    if category and category.lower() != "all":
        db_query = db_query.filter(ScannedProduct.category.ilike(f"%{category.strip()}%"))

    if q_clean:
        # Match tokens in product_name, category, description, ingredients, or barcode
        tokens = [t for t in re.split(r"[\s]+", q_clean) if len(t) >= 2]
        if not tokens:
            tokens = [q_clean]
        for tok in tokens:
            pattern = f"%{tok}%"
            db_query = db_query.filter(
                or_(
                    ScannedProduct.product_name.ilike(pattern),
                    ScannedProduct.category.ilike(pattern),
                    ScannedProduct.description.ilike(pattern),
                    ScannedProduct.ingredients_json.ilike(pattern),
                    ScannedProduct.barcode.ilike(pattern),
                )
            )

    rows = db_query.order_by(ScannedProduct.id.desc()).all()
    return [to_product_detail(r) for r in rows]

def get_product_by_id(db: Session, product_id: int, seed_if_empty: bool = True) -> Optional[ProductDetail]:
    if seed_if_empty:
        ensure_sample_scanned_products(db)
    row = db.query(ScannedProduct).filter(ScannedProduct.id == product_id).first()
    return to_product_detail(row) if row else None
