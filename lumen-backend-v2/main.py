from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.profile import router as profile_router
from api.captures import router as captures_router
from api.feed import router as feed_router
from api.connections import router as connections_router
from api.syntheses import router as syntheses_router
from api.chat import router as chat_router
from api.search import router as search_router
from api.power_functions import router as power_functions_router
from api.jobs import router as jobs_router
from api.graph import router as graph_router

app = FastAPI(title="Lumen API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(profile_router, prefix="/api/profile", tags=["profile"])
app.include_router(captures_router, prefix="/api/captures", tags=["captures"])
app.include_router(feed_router, prefix="/api/feed", tags=["feed"])
app.include_router(connections_router, prefix="/api/connections", tags=["connections"])
app.include_router(syntheses_router, prefix="/api/syntheses", tags=["syntheses"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
app.include_router(search_router, prefix="/api/search", tags=["search"])
app.include_router(power_functions_router, prefix="/api/power-functions", tags=["power-functions"])
app.include_router(jobs_router, prefix="/api/jobs", tags=["jobs"])
app.include_router(graph_router, prefix="/api/graph", tags=["graph"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
