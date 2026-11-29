#!/usr/bin/env bash
# Chapter 11 test drive: one conversation, six questions, and which copy answered each one.
set -euo pipefail
ask() {
  curl -s -i -X POST localhost:8000/chat -H "X-API-Key: pretend-key-maya" -H "Content-Type: application/json" -d "$1"
}
show() {  # which copy answered, and the start of its plan (or its error)
  local copy answer
  copy=$(echo "$1" | grep -i '^x-served-by' | cut -d' ' -f2 | tr -d '\r')
  answer=$(echo "$1" | grep -o '"plan":"[^.]*' | cut -c9- || true)
  [[ -z "$answer" ]] && answer=$(echo "$1" | grep -o '"detail":"[^"]*' | cut -c11- || true)
  echo "$copy  $answer"
}
reply=$(ask '{"message": "Plan 2 days in Lisbon"}')
cid=$(echo "$reply" | sed -n 's/.*"conversation_id":"\([^"]*\)".*/\1/p')
show "$reply"
for days in 3 4 5 6 7; do
  show "$(ask "{\"message\": \"Make it $days days\", \"conversation_id\": \"$cid\"}")"
done
