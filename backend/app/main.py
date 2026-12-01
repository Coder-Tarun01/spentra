"""Spentra FastAPI application factory and entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from .services.websocket_manager import ws_manager
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import SessionLocal, create_all, engine
from .routers import auth, budget, stats, transactions, users
from .schemas import HealthOut
from .seed import seed_demo_data
from .utils.time import now_local

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Create the schema and bootstrap data on startup."""
    create_all()
    with SessionLocal() as db:
        seed_demo_data(db)
    yield


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    application = FastAPI(
        title=settings.app_name,
        description=settings.app_description,
        version=settings.app_version,
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(auth.router, prefix=settings.api_prefix)
    application.include_router(users.router, prefix=settings.api_prefix)
    application.include_router(transactions.router, prefix=settings.api_prefix)
    application.include_router(budget.router, prefix=settings.api_prefix)
    application.include_router(stats.router, prefix=settings.api_prefix)

    @application.get("/", tags=["meta"])
    def root() -> dict[str, str]:
        """Service banner with useful links."""
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "api_prefix": settings.api_prefix,
            "docs": "/docs",
        }

    @application.websocket(f"{settings.api_prefix}/ws/transactions")
    async def websocket_transactions(websocket: WebSocket):
        await ws_manager.connect(websocket)
        try:
            while True:
                await websocket.receive_text()
        except WebSocketDisconnect:
            ws_manager.disconnect(websocket)

    @application.get(
        f"{settings.api_prefix}/health", response_model=HealthOut, tags=["meta"]
    )
    def health() -> HealthOut:
        """Liveness probe including the active database dialect and timezone."""
        return HealthOut(
            service=settings.app_name,
            version=settings.app_version,
            timezone=settings.app_timezone,
            database=engine.url.get_backend_name(),
        )

    return application


app = create_app()
