"""The incident brief's LLM: a Raspberry Pi AI HAT+ 2 (Hailo-10H) serving a small model through
hailo-ollama, an Ollama-compatible API on this Pi (CANARY_LLM_URL, CANARY_LLM_MODEL).

Local to the hub by design: there is no cloud model, so incident facts never leave the building's
network. run_probe() asks GET /api/tags every PROBE_INTERVAL_S whether the server answers and lists
the model; accelerator_status() reports that (GET /api/v1/cluster) and chat() does not wait on a
server the probe found offline. chat() answers None on any failure: callers fall back to a template.
"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Callable
from contextlib import closing
import http.client
import json
import logging
import re
import socket
import threading
from urllib.parse import urlsplit
import urllib.request

from app.config import settings

log = logging.getLogger("canary.ai")

PROBE_INTERVAL_S = 30.0
PROBE_TIMEOUT_S = 2.0
CHAT_TIMEOUT_S = 60.0  # a 1.5B model on the HAT writes a brief in well under this

_online: bool | None = None  # what the last probe found; None: not probed yet
_slot = asyncio.Semaphore(1)  # the HAT writes one answer at a time; queued briefs must not each hold a thread
_THINK = re.compile(r"<think>.*?(?:</think>|$)|</think>", re.I | re.S)
_THINK_TAG = re.compile(r"</?think>", re.I)


def accelerator_status() -> dict | None:
    """This node's LLM as GET /api/v1/cluster shows it; None without CANARY_LLM_URL."""
    if not settings.llm_url:
        return None
    return {"kind": "hailo-ollama", "online": bool(_online), "model": settings.llm_model}


def _request(url: str, body: bytes | None, timeout: float) -> bytes:
    request = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:  # noqa: S310 - hailo-ollama on this Pi
        return response.read()


async def _call(path: str, body: bytes | None, timeout: float) -> bytes:
    """GET (no body) or POST to hailo-ollama off the event loop; raises on failure or timeout."""
    url = settings.llm_url.rstrip("/") + path
    return await asyncio.wait_for(asyncio.to_thread(_request, url, body, timeout), timeout + 0.5)


def _model_key(name: str) -> str:
    return name.strip().lower().removesuffix(":latest")  # Ollama: "m" and "m:latest" are one model


def _listed(tags: object, model: str) -> bool:
    """Whether an /api/tags answer lists `model`. Ollama answers {"models": [{"name": ...}]};
    a bare list, plain strings or a `model` key are accepted too."""
    entries = tags.get("models") if isinstance(tags, dict) else tags
    names: list[object] = []
    for entry in entries if isinstance(entries, list) else ():
        names += [entry.get("name"), entry.get("model")] if isinstance(entry, dict) else [entry]
    return _model_key(model) in {_model_key(n) for n in names if isinstance(n, str)}


async def probe() -> bool:
    """Whether hailo-ollama answers and lists CANARY_LLM_MODEL; remembered for chat() and the status."""
    global _online
    try:
        online = _listed(json.loads(await _call("/api/tags", None, PROBE_TIMEOUT_S)), settings.llm_model)
    except Exception:  # noqa: BLE001 - refused, timeout, not JSON: offline
        online = False
    if online and not _online:
        log.info("LLM %s online at %s", settings.llm_model, settings.llm_url)
    elif not online and _online is not False:
        log.log(logging.WARNING if _online else logging.INFO,
                "LLM %s not available at %s (down, or the model is not pulled): briefs use the template",
                settings.llm_model, settings.llm_url)
    _online = online
    return online


async def run_probe(stop: asyncio.Event) -> None:
    """Probe every PROBE_INTERVAL_S until `stop` (main.py starts it when CANARY_LLM_URL is set)."""
    while not stop.is_set():
        await probe()
        try:
            await asyncio.wait_for(stop.wait(), timeout=PROBE_INTERVAL_S)
        except asyncio.TimeoutError:
            pass


def _answer(raw: bytes) -> str:
    """The text of an /api/chat reply: `message.content` (or `response`, the /api/generate field)
    of one JSON document, or of every line when the server streams NDJSON anyway."""
    body = raw.decode("utf-8", "replace")
    try:
        docs = [json.loads(body)]
    except json.JSONDecodeError:
        docs = [json.loads(line) for line in body.splitlines() if line.strip()]
    parts = []
    for doc in docs:
        if not isinstance(doc, dict):
            continue
        message = doc.get("message")
        part = message.get("content") if isinstance(message, dict) else doc.get("response")
        if isinstance(part, str):
            parts.append(part)
    return _THINK.sub("", "".join(parts)).strip()


def _start_chat_worker[T](worker: Callable[[], T]) -> asyncio.Future[T]:
    slot = _slot
    try:
        job = asyncio.get_running_loop().run_in_executor(None, worker)
    except BaseException:
        slot.release()
        raise

    def finished(future: asyncio.Future[T]) -> None:
        # A cancelled caller can leave the blocking HTTP request running.
        slot.release()
        if not future.cancelled():
            future.exception()

    job.add_done_callback(finished)
    return job


async def chat(system: str, user: str) -> str | None:
    """The model's answer to a system and a user message, or None: no CANARY_LLM_URL, the probe found
    it offline, or the call failed, took longer than CHAT_TIMEOUT_S or came back empty."""
    if not settings.llm_url or _online is False:
        return None
    body = json.dumps({
        "model": settings.llm_model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "stream": False,
    }).encode()

    def worker() -> bytes:
        url = settings.llm_url.rstrip("/") + "/api/chat"
        return _request(url, body, CHAT_TIMEOUT_S)

    try:
        await asyncio.wait_for(_slot.acquire(), CHAT_TIMEOUT_S)
    except asyncio.TimeoutError:
        log.warning("LLM %s busy with other briefs: template instead", settings.llm_model)
        return None
    try:
        job = _start_chat_worker(worker)
        raw = await asyncio.wait_for(asyncio.shield(job), CHAT_TIMEOUT_S + 0.5)
        return _answer(raw) or None
    except Exception as exc:  # noqa: BLE001 - the template takes over
        log.warning("LLM %s failed: %r", settings.llm_model, exc)
        return None


async def chat_stream(system: str, user: str) -> AsyncIterator[str]:
    """Stream text chunks from hailo-ollama (/api/chat with stream=true), stripping <think> blocks.
    Yields nothing when the LLM is unconfigured, offline, or fails."""
    if not settings.llm_url or _online is False:
        return
    body = json.dumps({
        "model": settings.llm_model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "stream": True,
    }).encode()
    queue: asyncio.Queue[str | None] = asyncio.Queue()
    loop = asyncio.get_running_loop()
    deadline = loop.time() + CHAT_TIMEOUT_S
    stopped = threading.Event()
    connection_socket: socket.socket | None = None

    def stop() -> None:
        if stopped.is_set():
            return
        stopped.set()
        if connection_socket is not None:
            try:
                # Shutdown wakes the worker's buffered read so it can close the response.
                connection_socket.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
        queue.put_nowait(None)

    def _worker() -> None:
        nonlocal connection_socket
        try:
            url = urlsplit(settings.llm_url.rstrip("/") + "/api/chat")
            connection_type = {"http": http.client.HTTPConnection, "https": http.client.HTTPSConnection}[url.scheme]
            remaining = deadline - loop.time()
            if stopped.is_set() or remaining <= 0:
                return
            with closing(connection_type(url.hostname, url.port, timeout=remaining)) as connection:
                connection.connect()
                connection_socket = connection.sock
                if stopped.is_set():
                    return
                path = url.path + (f"?{url.query}" if url.query else "")
                connection.request("POST", path, body=body, headers={"Content-Type": "application/json"})
                with connection.getresponse() as response:
                    if response.status == 200:
                        read_chunks(response)
        except Exception as exc:  # noqa: BLE001
            if not stopped.is_set():
                log.warning("LLM stream %s failed: %r", settings.llm_model, exc)

    def read_chunks(resp: http.client.HTTPResponse) -> None:
        in_think = False
        pending = ""
        for raw_line in resp:
            if stopped.is_set():
                break
            line = raw_line.decode("utf-8", "replace").strip()
            if not line:
                continue
            try:
                doc = json.loads(line)
            except json.JSONDecodeError:
                continue
            msg = doc.get("message")
            token = msg.get("content") if isinstance(msg, dict) else doc.get("response")
            if not isinstance(token, str) or not token:
                continue
            pending += token
            parts = []
            while tag := _THINK_TAG.search(pending):
                if not in_think:
                    parts.append(pending[:tag.start()])
                in_think = tag.group().lower() == "<think>"
                pending = pending[tag.end():]
            suffix = pending.rfind("<")
            if suffix >= 0 and any(t.startswith(pending[suffix:].lower()) for t in ("<think>", "</think>")):
                visible, pending = pending[:suffix], pending[suffix:]
            else:
                visible, pending = pending, ""
            if not in_think:
                parts.append(visible)
            clean = "".join(parts)
            if clean and not stopped.is_set():
                loop.call_soon_threadsafe(queue.put_nowait, clean)

    timer = loop.call_at(deadline, stop)
    try:
        await asyncio.wait_for(_slot.acquire(), max(0, deadline - loop.time()))
        job = _start_chat_worker(_worker)
        job.add_done_callback(lambda _: queue.put_nowait(None))
        while not stopped.is_set():
            chunk = await queue.get()
            if chunk is None or stopped.is_set():
                break
            yield chunk
    except asyncio.TimeoutError:
        return
    except Exception as exc:  # noqa: BLE001 - the template takes over
        log.warning("LLM stream %s failed: %r", settings.llm_model, exc)
    finally:
        timer.cancel()
        stop()
