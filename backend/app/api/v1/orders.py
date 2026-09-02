from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_staff
from app.db.database import get_db
from app.models.user import User
from app.schemas.order import OrderCreate, OrderResponse, OrderStatusUpdate
from app.services.order_service import (
    create_order,
    get_all_orders_for_staff,
    get_order,
    get_orders,
    update_order_status_by_staff,
)
from app.tasks.order_notifications import send_order_confirmation_notification

router = APIRouter(
    prefix="/orders",
    tags=["Orders"],
)


@router.post(
    "",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_order_endpoint(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        new_order = create_order(
            db=db,
            user_id=current_user.id,
            order_data=order_data,
        )

        # Trigger Celery background notification task with direct fallback
        try:
            send_order_confirmation_notification.delay(new_order.id)
        except Exception:
            try:
                send_order_confirmation_notification(new_order.id)
            except Exception:
                pass

        return new_order

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


@router.get(
    "",
    response_model=list[OrderResponse],
)
def get_orders_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_orders(
        db=db,
        user_id=current_user.id,
    )


# Staff endpoint to list ALL orders
@router.get(
    "/admin/all",
    response_model=list[OrderResponse],
    dependencies=[Depends(require_staff)],
)
def get_all_orders_endpoint(
    db: Session = Depends(get_db),
):
    return get_all_orders_for_staff(db=db)


@router.get(
    "/{order_id}",
    response_model=OrderResponse,
)
def get_order_endpoint(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = get_order(
        db=db,
        order_id=order_id,
        user_id=current_user.id,
    )

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    return order


# Staff endpoint to update order status
@router.patch(
    "/{order_id}/status",
    response_model=OrderResponse,
    dependencies=[Depends(require_staff)],
)
def update_order_status_endpoint(
    order_id: int,
    status_data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        updated_order = update_order_status_by_staff(
            db=db,
            order_id=order_id,
            new_status=status_data.status,
            changed_by=current_user.id,
        )

        if not updated_order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )

        return updated_order

    except ValueError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(err),
        ) from err
