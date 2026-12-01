"""WebSocket connection manager for real-time transaction updates."""

from __future__ import annotations

from typing import Any
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict[str, Any]) -> None:
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)


ws_manager = ConnectionManager()


def broadcast_from_thread(message: dict[str, Any]) -> None:
    """Schedule :meth:`ConnectionManager.broadcast` from a sync endpoint.

    FastAPI runs plain ``def`` endpoints in a worker thread, where
    ``asyncio.create_task`` raises "no running event loop" - which is why live
    updates were silently dropped before.  ``anyio.from_thread.run`` hands the
    coroutine back to the event loop that owns the WebSockets.

    Notifications are best-effort: a failure here must never break the request.
    """
    try:
        from anyio import from_thread

        from_thread.run(ws_manager.broadcast, message)
    except Exception:  # noqa: BLE001 - realtime updates are optional
        pass

