from fastapi import FastAPI

from app.api.v1.products import router as products_router
from app.api.v1.categories import router as categories_router
from app.api.v1.auth import router as auth_router
from app.api.v1.orders import router as orders_router

app = FastAPI(
    title="Deepak Stores API",
    version="0.1.0",
)

app.include_router(
    products_router,
    prefix="/api/v1",
)

app.include_router(
    products_router,
    prefix="/api/v1",
)

app.include_router(
    categories_router,
    prefix="/api/v1",
)



@app.get("/health")
def health_check():
    return {"status": "ok"}

app.include_router(
    auth_router,
    prefix="/api/v1",
)

app.include_router(
    orders_router,
    prefix="/api/v1",
)