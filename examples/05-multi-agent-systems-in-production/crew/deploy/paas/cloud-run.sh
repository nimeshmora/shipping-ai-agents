#!/usr/bin/env bash
# Chapter 11. The crew on Google Cloud Run. Read the chapter before you run this: it costs money.
# You need: gcloud, logged in, a project with billing, and these two secrets in Secret Manager:
#   crew-api-keys  (the CREW_API_KEYS value)      crew-database-url  (your Supabase connection string)
# Redis: make a Memorystore for Valkey instance in the same region and put its address in REDIS_URL.
set -euo pipefail

PROJECT=my-project
REGION=europe-west1
IMAGE=docker.io/yourname/crew:1.0      # Cloud Run can run images straight from Docker Hub
REDIS_URL=redis://10.0.0.3:6379/0      # your Memorystore address

# The API: a service. It gets an https:// address, and scales to zero when nobody is using it.
gcloud run deploy crew-api \
  --project "$PROJECT" --region "$REGION" --image "$IMAGE" \
  --port 8000 --allow-unauthenticated \
  --timeout 300 \
  --min-instances 0 --max-instances 5 \
  --set-env-vars "MODEL=pretend,REDIS_URL=$REDIS_URL" \
  --set-secrets "CREW_API_KEYS=crew-api-keys:latest,DATABASE_URL=crew-database-url:latest" \
  --network default --subnet default        # so it can reach Memorystore on the private network

# The worker: a worker pool. No web address, it just runs and takes jobs from Redis.
gcloud run worker-pools deploy crew-worker \
  --project "$PROJECT" --region "$REGION" --image "$IMAGE" \
  --command celery --args="-A,worker,worker,--loglevel=info" \
  --set-env-vars "MODEL=pretend,REDIS_URL=$REDIS_URL" \
  --set-secrets "DATABASE_URL=crew-database-url:latest" \
  --network default --subnet default
