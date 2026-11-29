from contextlib import asynccontextmanager

import uvicorn
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from lib.db import client, ensure_indexes
from routers.auth import router as auth_router
from routers.dashboard import router as dashboard_router
from routers.history import router as history_router
from routers.requests import router as requests_router
from routers.users import router as users_router

@asynccontextmanager
async def lifespan(_: FastAPI):
    await ensure_indexes()
    try:
        from seed import main as seed_database
        await seed_database()
    except Exception as exc:
        print(f"Database seed skipped or failed: {exc}")
    yield
    client.close()


app = FastAPI(title="DTL Maintenance Requests API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(requests_router)
api_router.include_router(dashboard_router)
api_router.include_router(history_router)

# Include the router in the main app
app.include_router(api_router)


if __name__ == "__main__":
    uvicorn.run("server:app", host="127.0.0.1", port=8001, reload=True)