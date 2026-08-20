from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.schemas.order import OrderCreate


def create_order(
    db: Session,
    user_id: int,
    order_data: OrderCreate,
) -> Order:

    order = Order(
        user_id=user_id,
        status="pending",
        total_amount=0,
    )

    db.add(order)
    db.flush()

    total_amount = 0

    for item_data in order_data.items:
        product = db.scalar(
            select(Product).where(
                Product.id == item_data.product_id,
                Product.is_active == True,
            )
        )

        if product is None:
            raise ValueError(
                f"Product {item_data.product_id} not found"
            )

        if product.stock_quantity < item_data.quantity:
            raise ValueError(
                f"Insufficient stock for product {product.id}"
            )

        unit_price = product.price
        subtotal = unit_price * item_data.quantity

        order_item = OrderItem(
            order_id=order.id,
            product_id=product.id,
            quantity=item_data.quantity,
            unit_price=unit_price,
            subtotal=subtotal,
        )

        db.add(order_item)

        product.stock_quantity -= item_data.quantity

        total_amount += subtotal

    order.total_amount = total_amount

    db.commit()
    db.refresh(order)

    return order

def get_orders(
    db: Session,
    user_id: int,
) -> list[Order]:
    return list(
        db.scalars(
            select(Order)
            .where(Order.user_id == user_id)
            .order_by(Order.created_at.desc())
        ).all()
    )

def get_order(
    db: Session,
    order_id: int,
    user_id: int,
) -> Order | None:
    return db.scalar(
        select(Order).where(
            Order.id == order_id,
            Order.user_id == user_id,
        )
    )