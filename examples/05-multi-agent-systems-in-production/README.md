# Notebook #5: Multi-Agent Systems in Production

The code for [Multi-Agent Systems in Production](https://nimeshmora.github.io/shipping-ai-agents/notebooks/multi-agent-systems-in-production/).
You take Botley's crew, three AI agents that plan trips together, from your laptop to a secure, watched service in the cloud.

## What you need

- Python 3.11 or newer, for Chapters 1 to 6
- Docker with Compose, from Chapter 7 on
- For Chapters 2 and 3, a Linux machine to practise on. The book uses [Multipass](https://canonical.com/multipass).

You don't need an API key. The crew uses a pretend model unless you set `MODEL=claude` and `ANTHROPIC_API_KEY`.
The cloud chapters (8 to 11) need an AWS, Google Cloud or Azure account, and they cost money while things are running.
Each chapter says roughly how much.

## Start here

```bash
git clone https://github.com/nimeshmora/shipping-ai-agents.git
cd shipping-ai-agents/examples/05-multi-agent-systems-in-production/crew
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python run.py "Plan 3 days in Lisbon"
```

## Which files go with which chapter

Everything is in [`crew/`](crew/).

| Chapter | Files |
|---|---|
| 1. Meet the crew | `run.py`, `crew/agents.py`, `crew/brain.py`, `crew/tools.py` |
| 2. A computer with no screen | `deploy/systemd/crew.service` |
| 3. How does a request find the crew? | (no files) |
| 4. Giving the crew an API | `app.py`, `requirements.txt` |
| 5. Don't make them wait | `app.py` (`/chat/stream`, `/jobs`), `worker.py` |
| 6. The crew forgets everything | `crew/store.py`, `sql/schema.sql`, `sql/supabase-rls.sql` |
| 7. One image, four containers | `Dockerfile`, `.dockerignore`, `compose.yaml`, `.env.example` |
| 8. A server of your own | `deploy/server/compose.yaml`, `deploy/nginx/crew.conf` |
| 9. Stop deploying by hand | `deploy/github/deploy.yml` |
| 10. The server, written down | `deploy/terraform/main.tf`, `deploy/ansible/` |
| 11. Let the cloud run it | `deploy/paas/` |
| 12. Someone is trying to trick the crew | `crew/safety.py`, the rate limit in `app.py` |
| 13. The crew that wouldn't stop | the limits in `crew/agents.py`, `/approvals` in `app.py`, `worker.py` |
| 14. What is the crew doing? | `crew/tracing.py`, the `crew_run` log line in `crew/agents.py` |
| 15. Is version 2 better? | `evals/` |
| 16. Ready for launch? | (no files) |

## Checking that everything still works

```bash
./test.sh
```

This builds the crew, starts it with Docker Compose as `crew-test`, and checks what each chapter says:
the API, memory in Postgres, streaming (also through Nginx), background jobs, the safety checks, rate limits,
approvals and the evals gate. It also checks the Terraform and Ansible files. It doesn't touch any cloud.
Use `./test.sh --keep` to leave the crew running afterwards.
