from pydantic import BaseModel, Field


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)

    quantity: int = Field(
        gt=0,
    )


class OrderCreate(BaseModel):
    items: list[OrderItemCreate] = Field(
        min_length=1,
    )


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: int
    subtotal: int

    model_config = {
        "from_attributes": True,
    }


class OrderResponse(BaseModel):
    id: int
    user_id: int
    status: str
    total_amount: int
    items: list[OrderItemResponse]

    model_config = {
        "from_attributes": True,
    }


class OrderStatusUpdate(BaseModel):
    status: str
