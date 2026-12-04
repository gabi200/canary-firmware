"""Acks from the demo simulator (`building_sim.py --mqtt-control`) on `canary/demo-sim/control/ack`.

The Demo Director registers a `request_id` before it publishes a control message and waits for
the matching `{"request_id", "ok", ...}` answer; the MQTT consumer hands every ack to
`handle_ack`. Unknown, late, refused or malformed acks are dropped.
"""

from __future__ import annotations

import asyncio
import json
import logging
from collections.abc import Awaitable, Callable

ACK_TOPIC = "canary/demo-sim/control/ack"

log = logging.getLogger("canary.demo")

_waiters: dict[str, asyncio.Future[bool]] = {}


async def send_and_wait(request_id: str, send: Callable[[], Awaitable[bool]], timeout: float) -> bool:
    """Run `send` (False: not sent) and wait up to `timeout` s for the simulator's ack.
    True only when an ack with this request_id and `"ok": true` arrives in time."""
    future: asyncio.Future[bool] = asyncio.get_running_loop().create_future()
    _waiters[request_id] = future  # before sending: the ack may beat the publish's return
    try:
        if not await send():
            return False
        return await asyncio.wait_for(future, timeout)
    except asyncio.TimeoutError:
        return False
    finally:
        _waiters.pop(request_id, None)


def handle_ack(raw: bytes) -> None:
    """One message on the ack topic. Never raises."""
    try:
        data = json.loads(raw)
    except ValueError:
        log.debug("ignoring a malformed demo simulator ack")
        return
    request_id = data.get("request_id") if isinstance(data, dict) else None
    future = _waiters.get(request_id) if isinstance(request_id, str) else None
    if future is not None and not future.done():
        future.set_result(data.get("ok") is True)
