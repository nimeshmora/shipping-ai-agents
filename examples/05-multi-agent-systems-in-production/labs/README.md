# Test drives

The "Test drive" boxes in the notebook use these folders. Each one runs on your laptop with Docker, with no cloud account.
Most of them build the crew's image from `../crew`, so the first run takes a minute or two.

| Chapter | Folder | What you try |
|---|---|---|
| 8. A server of your own | `ch08-nginx` | The crew behind Nginx. Watch events stream through it, and watch an impatient Nginx cut a slow stream. |
| 9. Stop deploying by hand | `ch09-rollback` | Deploy a version that crashes, and watch the deploy script put the old one back. |
| 11. Let the cloud run it | `ch11-three-copies` | Three copies of the API share one conversation through Postgres. Without Postgres, they can't. |
| 13. The crew that wouldn't stop | `ch13-worker` | Kill a worker halfway through a job, and watch the job come back. |
| 16. Ready for launch? | (uses `../crew`) | Game day: stop Redis, then Postgres, and see what `/health` and the crew do. |

`stream_times.py` prints when each streamed event arrived. It needs only Python.

Run one lab at a time, and `docker compose down` in its folder when you've finished. They use the same ports (8000, 8080 and 8081).
