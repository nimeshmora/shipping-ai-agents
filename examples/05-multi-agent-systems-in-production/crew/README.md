# Botley's crew

The example app for Notebook #5, *Multi-Agent Systems in Production*: three agents that plan trips together.
Botley (the lead) decides what to do, the finder uses tools to find flights and hotels, and the writer writes the plan.

```bash
python run.py "Plan 3 days in Lisbon"                       # Chapter 1: on the command line
CREW_API_KEYS=maya:pretend-key-maya uvicorn app:app --port 8000   # Chapter 4: as an API
cp .env.example .env && docker compose up -d --build         # Chapter 7: everything, in containers
```

It uses a pretend model, so you need no API key and it costs nothing. The pretend model adds up costs
as if it were Claude Opus 5.5, so the numbers look real. To use Claude, set `MODEL=claude` and `ANTHROPIC_API_KEY`.

The [notebook's README](../README.md) says which files go with which chapter.
