from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.crafts import router as crafts_router
from api.captures import router as captures_router

app = FastAPI(title="Lumen API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crafts_router, prefix="/api/crafts", tags=["crafts"])
app.include_router(captures_router, prefix="/api/captures", tags=["captures"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "3.0.0"}
