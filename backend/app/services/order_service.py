from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_status_history import OrderStatusHistory
from app.models.product import Product
from app.schemas.order import OrderCreate
from app.services.audit_service import write_audit_log

ORDER_STATUSES = {
    "pending_confirmation",
    "confirmed",
    "ready_for_pickup",
    "completed",
    "cancelled",
}


ALLOWED_STATUS_TRANSITIONS = {
    "pending_confirmation": {
        "confirmed",
        "cancelled",
    },
    "confirmed": {
        "ready_for_pickup",
        "cancelled",
    },
    "ready_for_pickup": {
        "completed",
    },
    "completed": set(),
    "cancelled": set(),
}


def create_order(
    db: Session,
    user_id: int,
    order_data: OrderCreate,
) -> Order:
    """
    Create a pickup order.

    Stock is validated here but NOT reduced.
    Stock is reduced only when staff confirms the order.
    """

    order = Order(
        user_id=user_id,
        status="pending_confirmation",
        total_amount=0,
    )

    db.add(order)
    db.flush()

    total_amount = 0

    for item_data in order_data.items:
        product = db.scalar(
            select(Product).where(
                Product.id == item_data.product_id,
                Product.is_active,
            )
        )

        if product is None:
            raise ValueError(f"Product {item_data.product_id} not found")

        if product.stock_quantity < item_data.quantity:
            raise ValueError(f"Insufficient stock for product {product.id}")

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


def get_all_orders_for_staff(
    db: Session,
) -> list[Order]:
    """Retrieve all orders for staff/admin view."""

    return list(db.scalars(select(Order).order_by(Order.created_at.desc())).all())


def _validate_status_transition(
    current_status: str,
    new_status: str,
) -> None:
    if new_status not in ORDER_STATUSES:
        raise ValueError(
            f"Invalid status '{new_status}'. Allowed: {sorted(ORDER_STATUSES)}"
        )

    allowed = ALLOWED_STATUS_TRANSITIONS.get(
        current_status,
        set(),
    )

    if new_status not in allowed:
        raise ValueError(
            f"Cannot change order status from '{current_status}' to '{new_status}'"
        )


def _add_status_history(
    db: Session,
    order: Order,
    old_status: str,
    new_status: str,
    changed_by: int | None,
    note: str | None = None,
) -> None:
    history = OrderStatusHistory(
        order_id=order.id,
        old_status=old_status,
        new_status=new_status,
        changed_by=changed_by,
        note=note,
    )

    db.add(history)


def update_order_status_by_staff(
    db: Session,
    order_id: int,
    new_status: str,
    changed_by: int,
    note: str | None = None,
) -> Order | None:
    """
    Update an order status as staff.

    Confirmation and stock deduction happen in the same
    database transaction.

    Cancelling a confirmed order restores its stock in
    the same transaction.
    """

    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update())

    if order is None:
        return None

    old_status = order.status

    _validate_status_transition(
        current_status=old_status,
        new_status=new_status,
    )

    # Confirming an order reserves/deducts stock.
    if new_status == "confirmed":
        for item in order.items:
            product = db.scalar(
                select(Product).where(Product.id == item.product_id).with_for_update()
            )

            if product is None:
                raise ValueError(f"Product {item.product_id} not found")

            if not product.is_active:
                raise ValueError(f"Product {product.id} is no longer available")

            if product.stock_quantity < item.quantity:
                raise ValueError(f"Insufficient stock for product {product.id}")

            product.stock_quantity -= item.quantity

    # Cancelling a confirmed order restores stock.
    elif new_status == "cancelled" and old_status == "confirmed":
        for item in order.items:
            product = db.scalar(
                select(Product).where(Product.id == item.product_id).with_for_update()
            )

            if product is None:
                raise ValueError(f"Product {item.product_id} not found")

            product.stock_quantity += item.quantity

    order.status = new_status

    _add_status_history(
        db=db,
        order=order,
        old_status=old_status,
        new_status=new_status,
        changed_by=changed_by,
        note=note,
    )

    write_audit_log(
        db,
        action="order_status_change",
        entity_type="order",
        entity_id=order.id,
        actor_user_id=changed_by,
        details={
            "old_status": old_status,
            "new_status": new_status,
            "note": note,
        },
    )

    db.commit()
    db.refresh(order)

    return order
