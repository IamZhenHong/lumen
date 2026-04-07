from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.captures import router as captures_router
from app.api.feed import router as feed_router
from app.api.chat import router as chat_router
from app.api.search import router as search_router
from app.api.connections import router as connections_router
from app.api.power_functions import router as power_functions_router
from app.api.jobs import router as jobs_router
from app.api.crafts import router as crafts_router

app = FastAPI(title="Lumen API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(captures_router, prefix="/api/captures", tags=["captures"])
app.include_router(feed_router, prefix="/api/feed", tags=["feed"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
app.include_router(search_router, prefix="/api/search", tags=["search"])
app.include_router(connections_router, prefix="/api/connections", tags=["connections"])
app.include_router(power_functions_router, prefix="/api/power-functions", tags=["power-functions"])
app.include_router(jobs_router, prefix="/api/jobs", tags=["jobs"])
app.include_router(crafts_router, prefix="/api/crafts", tags=["crafts"])


@app.get("/health")
def health():
    return {"status": "ok"}
