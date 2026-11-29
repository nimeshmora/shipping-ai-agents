# Chapter 5. The background worker.
#
# The API puts a job on a queue in Redis and answers straight away with a job id.
# This worker takes jobs off the queue, runs the crew, and stores the result in Redis.
#
# Start it with:  celery -A worker worker --loglevel=info
# It needs REDIS_URL, the same as the API.

import os

from celery import Celery

from crew.agents import run_crew
from crew.store import store

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery = Celery("crew", broker=REDIS_URL, backend=REDIS_URL)
celery.conf.update(
    task_track_started=True,     # show STARTED, not only PENDING, while the crew works
    task_acks_late=True,         # if a worker dies mid-job, the job goes back on the queue (Chapter 13)
    worker_prefetch_multiplier=1,  # take one job at a time, so a long job doesn't hold others back
    task_soft_time_limit=int(os.environ.get("JOB_SOFT_LIMIT_SECONDS", "300")),  # ask the job to stop
    task_time_limit=int(os.environ.get("JOB_HARD_LIMIT_SECONDS", "360")),       # then stop it for good
    result_expires=24 * 3600,    # forget results after a day
    # With Redis, a job whose worker died goes back on the queue after this long (Chapter 13).
    # Keep it longer than task_time_limit, or a slow job could be given to a second worker while the first still works on it.
    broker_transport_options={"visibility_timeout": int(os.environ.get("JOB_REDELIVER_AFTER_SECONDS", "600"))},
    worker_redirect_stdouts_level="INFO",  # the crew's one-line logs are information, not warnings
)


@celery.task(name="plan_trip")
def plan_trip(message, conversation_id, user):
    history = store.history(conversation_id, user) or []
    done = None
    for event in run_crew(message, history):
        if event["type"] == "done":
            done = event
    store.add(conversation_id, "user", message)
    store.add(conversation_id, "assistant", done["plan"] or done["stopped"] or "")
    if done.get("needs_approval"):
        action = done["needs_approval"]
        done["approval_id"] = store.add_approval(conversation_id, user, action["tool"], action["input"])
    return {**done, "user": user, "conversation_id": conversation_id}
