from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationAuditResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_id: int | None = None
    service_request_id: int | None = None
    enquiry_id: int | None = None
    recipient: str
    channel: str
    event_type: str
    status: str
    payload: str | None = None
    error_message: str | None = None
    created_at: datetime
