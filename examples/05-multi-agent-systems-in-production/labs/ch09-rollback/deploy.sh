#!/usr/bin/env bash
# Chapter 9 test drive: the deploy job's script, to run on your laptop.
#   ./deploy.sh crew:1.1
# It switches to the new image, waits up to a minute for /health, and goes back to the old image if it never says ok.
set -e
NEW=$1
OLD=$(grep '^IMAGE=' .env | cut -d= -f2)
sed -i.bak "s#^IMAGE=.*#IMAGE=$NEW#" .env          # .bak: so the same command works on Mac and Linux
docker compose up -d
for i in $(seq 1 20); do
  curl -fs localhost:8000/health && echo && exit 0
  sleep 3
done
echo "The new version isn't healthy. Going back to $OLD" >&2
docker compose logs --tail=4 api
sed -i.bak "s#^IMAGE=.*#IMAGE=$OLD#" .env
docker compose up -d
exit 1
