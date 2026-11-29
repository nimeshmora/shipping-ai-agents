#!/usr/bin/env bash
# Chapter 11. The crew on Azure Container Apps. Read the chapter first: it costs money.
# You need: az, logged in, with the containerapp extension (az extension add --name containerapp).
set -euo pipefail

RG=crew-rg
LOCATION=westeurope
ENV=crew-env
IMAGE=docker.io/yourname/crew:1.0

az group create --name "$RG" --location "$LOCATION"
az containerapp env create --name "$ENV" --resource-group "$RG" --location "$LOCATION"

# The API: an app with external ingress. It gets an https:// address and can scale to zero.
az containerapp create --name crew-api --resource-group "$RG" --environment "$ENV" \
  --image "$IMAGE" --ingress external --target-port 8000 \
  --min-replicas 0 --max-replicas 5 \
  --secrets api-keys="$CREW_API_KEYS" database-url="$DATABASE_URL" redis-url="$REDIS_URL" \
  --env-vars MODEL=pretend CREW_API_KEYS=secretref:api-keys DATABASE_URL=secretref:database-url REDIS_URL=secretref:redis-url

# The worker: the same image with no ingress, and always one copy running.
az containerapp create --name crew-worker --resource-group "$RG" --environment "$ENV" \
  --image "$IMAGE" --min-replicas 1 --max-replicas 1 \
  --command celery --args "-A" "worker" "worker" "--loglevel=info" \
  --secrets database-url="$DATABASE_URL" redis-url="$REDIS_URL" \
  --env-vars MODEL=pretend DATABASE_URL=secretref:database-url REDIS_URL=secretref:redis-url
