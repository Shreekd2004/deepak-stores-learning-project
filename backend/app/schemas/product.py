from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ProductCreate(BaseModel):
    category_id: int
    name: str = Field(min_length=1, max_length=150)
    slug: str = Field(min_length=1, max_length=150)
    description: str | None = None
    sku: str = Field(min_length=1, max_length=100)
    price: int = Field(ge=0)
    stock_quantity: int = Field(ge=0)


class ProductUpdate(BaseModel):
    category_id: int | None = None
    name: str | None = Field(default=None, min_length=1, max_length=150)
    slug: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    sku: str | None = Field(default=None, min_length=1, max_length=100)
    price: int | None = Field(default=None, ge=0)
    stock_quantity: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class ProductImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    storage_key: str
    original_filename: str
    content_type: str
    size_bytes: int
    sort_order: int


class ProductImageUploadResponse(BaseModel):
    id: int
    product_id: int
    storage_key: str
    original_filename: str
    content_type: str
    size_bytes: int
    sort_order: int


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    name: str
    slug: str
    description: str | None
    sku: str
    price: int
    stock_quantity: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    images: list[ProductImageResponse] = []


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    page: int
    page_size: int
    total: int
    total_pages: int


class InventoryAdjustmentRequest(BaseModel):
    quantity_change: int = Field(
        ..., description="Positive to increase, negative to decrease"
    )
    reason: str = Field(min_length=1, max_length=500)


class InventoryAdjustmentResponse(BaseModel):
    product_id: int
    previous_stock: int
    new_stock: int
    quantity_change: int
    reason: str
    adjusted_by: int
