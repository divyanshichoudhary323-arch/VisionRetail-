from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, Float
from datetime import datetime, timezone
import json
from backend.app.core.database import Base

class ScannedProduct(Base):
    """
    Stores products captured via Recognition (Module 6), OCR Label Reader (Module 7),
    or verified scanned catalogue records so users can search and compare real
    scanned products without inventing prices, stock, or ratings.
    """
    __tablename__ = "scanned_products"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    product_name = Column(String(255), nullable=False, index=True)
    category = Column(String(120), nullable=True, index=True)
    description = Column(Text, nullable=True)
    source_type = Column(String(50), nullable=False, default="scanned")  # ocr_scan, vision_scan, sample_scan
    is_simulated = Column(Boolean, default=False, nullable=False)

    # Structured label fields (nullable when not detected - never guessed)
    ingredients_json = Column(Text, nullable=True)   # JSON list of strings
    allergens_json = Column(Text, nullable=True)     # JSON list of strings
    nutrition_json = Column(Text, nullable=True)     # JSON object matching NutritionFacts
    price = Column(String(64), nullable=True)
    expiry_date = Column(String(64), nullable=True)
    manufacturing_date = Column(String(64), nullable=True)
    barcode = Column(String(64), nullable=True, index=True)
    raw_ocr_text = Column(Text, nullable=True)
    confidence = Column(Float, nullable=True)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def get_ingredients(self):
        if not self.ingredients_json:
            return []
        try:
            return json.loads(self.ingredients_json)
        except Exception:
            return []

    def get_allergens(self):
        if not self.allergens_json:
            return []
        try:
            return json.loads(self.allergens_json)
        except Exception:
            return []

    def get_nutrition(self):
        if not self.nutrition_json:
            return None
        try:
            return json.loads(self.nutrition_json)
        except Exception:
            return None
