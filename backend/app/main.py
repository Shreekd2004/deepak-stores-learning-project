from fastapi import FastAPI

from app.api.v1.products import router as products_router


app = FastAPI(
    title="Deepak Stores API",
    version="0.1.0",
)


app.include_router(
    products_router,
    prefix="/api/v1",
)


@app.get("/health")
def health_check():
    return {"status": "ok"}