# Chapter 4. The crew as a web API.
#
#   GET  /health               is the crew able to work? (no key needed)
#   POST /chat                 ask the crew, get the whole answer at the end
#   POST /chat/stream          ask the crew, get each step as it happens (Server-Sent Events)
#   POST /jobs                 ask the crew, and come back later for the answer (Chapter 5)
#   GET  /jobs/{id}            is that job done yet?
#   GET  /approvals/{id}       an action that's waiting for a person (Chapter 13)
#   POST /approvals/{id}       approve or reject it
#
# Start it with:  uvicorn app:app --port 8000
#
# Settings (environment variables):
#   CREW_API_KEYS   who may call the crew, as name:key pairs: "maya:key-1,sam:key-2"
#   DATABASE_URL    Postgres for conversations (Chapter 6). Without it, they're kept in memory.
#   REDIS_URL       Redis for background jobs (Chapter 5) and shared rate limits (Chapter 12)
#   RATE_LIMIT      how often one key may ask the crew, such as "10/minute" (Chapter 12)

import os
import secrets
import socket

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from crew import brain, tools
from crew.agents import VERSION, run_crew
from crew.store import is_uuid, store

REDIS_URL = os.environ.get("REDIS_URL")
RATE_LIMIT = os.environ.get("RATE_LIMIT", "10/minute")

app = FastAPI(title="Botley's crew", version=VERSION)


@app.middleware("http")
async def say_which_copy(request: Request, call_next):
    # Chapter 11. Every reply says which copy of the API answered it, in a header.
    response = await call_next(request)
    response.headers["X-Served-By"] = socket.gethostname()
    return response


# ---------------------------------------------------------------- who is calling?

def read_api_keys():
    keys = {}
    for pair in os.environ.get("CREW_API_KEYS", "").split(","):
        if ":" in pair:
            name, key = pair.strip().split(":", 1)
            keys[key] = name
    return keys


API_KEYS = read_api_keys()
key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def caller(key: str | None = Depends(key_header)):
    """Returns the caller's name, or stops the request with 401."""
    for known, name in API_KEYS.items():
        if key and secrets.compare_digest(key, known):  # compare_digest takes the same time for every wrong key
            return name
    raise HTTPException(status_code=401, detail="Missing or wrong API key. Send it in the X-API-Key header.")


# ---------------------------------------------------------------- Chapter 12: rate limits

def key_for_limits(request: Request):
    return request.headers.get("X-API-Key", "") or request.client.host


# With REDIS_URL, every copy of the server shares one count. Without it, each copy counts on its own.
# If Redis goes down, each copy counts in its own memory until it's back (Chapter 16 found this one).
limiter = Limiter(key_func=key_for_limits, storage_uri=REDIS_URL or "memory://", in_memory_fallback_enabled=True)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ---------------------------------------------------------------- requests and replies

class Question(BaseModel):
    message: str = Field(min_length=1, max_length=4000, examples=["Plan 3 days in Lisbon"])
    conversation_id: str | None = None


class Decision(BaseModel):
    decision: str = Field(pattern="^(approve|reject)$")


def open_conversation(q: Question, user: str):
    """Finds the conversation (or starts one) and returns its id and earlier messages."""
    if q.conversation_id is None:
        return store.new_conversation(user), []
    history = store.history(q.conversation_id, user) if is_uuid(q.conversation_id) else None
    if history is None:
        raise HTTPException(status_code=404, detail="No conversation with that id.")
    return q.conversation_id, history


def save_turn(cid, user, message, done):
    store.add(cid, "user", message)
    store.add(cid, "assistant", done["plan"] or done["stopped"] or "")
    if done.get("needs_approval"):
        action = done["needs_approval"]
        done["approval_id"] = store.add_approval(cid, user, action["tool"], action["input"])


# ---------------------------------------------------------------- the endpoints

@app.get("/health")
def health():
    checks = {}
    try:
        store.ping()
        checks["store"] = f"ok ({store.kind})"
    except Exception as e:  # noqa: BLE001 - any failure means "not healthy"
        checks["store"] = f"failed: {type(e).__name__}"
    if REDIS_URL:
        try:
            import redis
            redis.Redis.from_url(REDIS_URL, socket_timeout=2).ping()
            checks["redis"] = "ok"
        except Exception as e:  # noqa: BLE001
            checks["redis"] = f"failed: {type(e).__name__}"
    healthy = all(v.startswith("ok") for v in checks.values())
    body = {"status": "ok" if healthy else "failing", "crew_version": VERSION, "model": brain.model_name(), "checks": checks}
    return JSONResponse(body, status_code=200 if healthy else 503)


@app.post("/chat")
@limiter.limit(RATE_LIMIT)
def chat(request: Request, q: Question, user: str = Depends(caller)):
    cid, history = open_conversation(q, user)
    done = None
    for event in run_crew(q.message, history):
        if event["type"] == "done":
            done = event
    save_turn(cid, user, q.message, done)
    return {"conversation_id": cid, **{k: v for k, v in done.items() if k != "type"}}


@app.post("/chat/stream", response_class=EventSourceResponse)
@limiter.limit(RATE_LIMIT)
def chat_stream(request: Request, q: Question, user: str = Depends(caller)):
    cid, history = open_conversation(q, user)
    yield ServerSentEvent(event="start", data={"conversation_id": cid})
    for event in run_crew(q.message, history):
        if event["type"] == "done":
            save_turn(cid, user, q.message, event)
        yield ServerSentEvent(event=event["type"], data={k: v for k, v in event.items() if k != "type"})


# ---------------------------------------------------------------- Chapter 5: background jobs

@app.post("/jobs", status_code=202)
@limiter.limit(RATE_LIMIT)
def start_job(request: Request, q: Question, user: str = Depends(caller)):
    if not REDIS_URL:
        raise HTTPException(status_code=501, detail="Background jobs need REDIS_URL and a worker (Chapter 5).")
    from worker import plan_trip
    cid, _ = open_conversation(q, user)
    try:
        job = plan_trip.apply_async((q.message, cid, user), retry=False)
    except Exception as e:  # noqa: BLE001 - Redis is down or can't be reached
        raise HTTPException(status_code=503, detail="The job queue isn't available. Try again soon.") from e
    return {"job_id": job.id, "conversation_id": cid, "check": f"/jobs/{job.id}"}


@app.get("/jobs/{job_id}")
def job_status(job_id: str, user: str = Depends(caller)):
    if not REDIS_URL:
        raise HTTPException(status_code=501, detail="Background jobs need REDIS_URL and a worker (Chapter 5).")
    from worker import celery
    job = celery.AsyncResult(job_id)
    if job.state == "SUCCESS":
        result = job.result
        if result.get("user") != user:
            raise HTTPException(status_code=404, detail="No job with that id.")
        return {"state": job.state, **{k: v for k, v in result.items() if k not in ("type", "user")}}
    if job.state == "FAILURE":
        return {"state": job.state, "error": repr(job.result)}
    return {"state": job.state}  # PENDING (waiting, or no such job) or STARTED


# ---------------------------------------------------------------- Chapter 13: a person says yes or no

@app.get("/approvals/{approval_id}")
def see_approval(approval_id: str, user: str = Depends(caller)):
    a = store.get_approval(approval_id, user) if is_uuid(approval_id) else None
    if not a:
        raise HTTPException(status_code=404, detail="No approval with that id.")
    return a


@app.post("/approvals/{approval_id}")
def decide(approval_id: str, d: Decision, user: str = Depends(caller)):
    a = store.get_approval(approval_id, user) if is_uuid(approval_id) else None
    if not a:
        raise HTTPException(status_code=404, detail="No approval with that id.")
    if a["status"] != "waiting":
        raise HTTPException(status_code=409, detail=f"This was already {a['status']}.")
    if d.decision == "reject":
        store.set_approval(approval_id, "rejected", None)
        return {"status": "rejected"}
    result = tools.TOOLS[a["tool"]](**a["input"])  # only now does the booking happen
    store.set_approval(approval_id, "approved", result)
    store.add(a["conversation_id"], "assistant", f"Booked: {result}")
    return {"status": "approved", "result": result}
