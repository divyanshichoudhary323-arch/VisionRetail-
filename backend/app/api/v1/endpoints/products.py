from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional

from backend.app.core.database import get_db
from backend.app.schemas.products import (
    ProductDetail,
    ProductSearchResponse,
    CompareProductsRequest,
    ProductComparisonResponse,
)
from backend.app.services.products.product_repository import (
    search_products,
    get_product_by_id,
)
from backend.app.services.products.comparison_service import compare_two_products

router = APIRouter()

@router.get("/search", response_model=ProductSearchResponse)
def search_product_catalog(
    q: str = Query("", description="Text or voice search query"),
    category: Optional[str] = Query(None, description="Optional category filter"),
    mode: str = Query("text", description="Search input mode: text or voice"),
    db: Session = Depends(get_db),
):
    """
    Searches previously scanned and stored products by text or voice query.
    Never invents stock availability, prices, or ratings.
    """
    results = search_products(db=db, query=q, category=category, seed_if_empty=True)
    empty_msg = None
    if len(results) == 0:
        empty_msg = (
            f"No scanned products matched '{q}'. Try a broader term or scan a product first."
            if q.strip()
            else "No scanned products available yet."
        )

    return ProductSearchResponse(
        query=q,
        search_mode=mode,
        total=len(results),
        results=results,
        source_note="Searching stored & previously scanned product records (no invented stock or ratings).",
        empty_message=empty_msg,
    )

@router.get("/{product_id}", response_model=ProductDetail)
def get_product_detail(product_id: int, db: Session = Depends(get_db)):
    """
    Retrieves complete details for a single scanned product by ID.
    """
    product = get_product_by_id(db=db, product_id=product_id, seed_if_empty=True)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with ID {product_id} was not found.",
        )
    return product

@router.post("/compare", response_model=ProductComparisonResponse)
def compare_products(req: CompareProductsRequest, db: Session = Depends(get_db)):
    """
    Compares two products side-by-side across nutrition (only when serving units are compatible),
    ingredients/allergens, and price (when reliable price data exists).
    Generates a spoken comparison summary in English or Hindi.
    """
    if req.product_a_id == req.product_b_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please select two different products to compare.",
        )

    product_a = get_product_by_id(db=db, product_id=req.product_a_id, seed_if_empty=True)
    product_b = get_product_by_id(db=db, product_id=req.product_b_id, seed_if_empty=True)

    if not product_a or not product_b:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or both selected products could not be found.",
        )

    return compare_two_products(product_a=product_a, product_b=product_b, language=req.language)
