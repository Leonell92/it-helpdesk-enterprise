"""In-process pub/sub for ticket updates (single uvicorn worker)."""

from __future__ import annotations

import asyncio
from typing import Any
from uuid import UUID

_queues: list[asyncio.Queue[dict[str, Any]]] = []


def register_subscriber() -> asyncio.Queue[dict[str, Any]]:
    q: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
    _queues.append(q)
    return q


def unregister_subscriber(q: asyncio.Queue[dict[str, Any]]) -> None:
    try:
        _queues.remove(q)
    except ValueError:
        pass


def notify_ticket_changed(ticket_id: UUID | str | None = None) -> None:
    """Call from sync route handlers after commit. Wakes WebSocket clients immediately."""
    tid = str(ticket_id) if ticket_id is not None else None
    msg: dict[str, Any] = {"type": "ticket_update", "ticket_id": tid}
    for q in list(_queues):
        try:
            q.put_nowait(msg)
        except asyncio.QueueFull:
            pass
